"use client";

import { Client, IMessage, StompSubscription } from "@stomp/stompjs";
import { WebRTCSignal } from "./webrtc";
import { getApiBaseUrl, ApiChatAttachment } from "./api";
import type { PollEventMessage, WhiteboardEventMessage } from "@/types";

export interface StompChatPayload {
  content: string;
  participantId?: string;
  messageType?: "TEXT" | "EMOJI" | "CODE" | "SYSTEM" | "FILE";
}

export interface StompChatMessageResponse {
  id: string;
  meetingId: string;
  sender?: {
    id?: string;
    participantId?: string;
    displayName: string;
    role?: string;
    avatarUrl?: string;
  };
  content: string;
  messageType: string;
  attachment?: ApiChatAttachment | null;
  sentAt: string;
}

interface HttpSignalEnvelope {
  seq: number;
  signal: WebRTCSignal;
}

export class MeetingStompService {
  private client: Client | null = null;
  private chatSubscription: StompSubscription | null = null;
  private webrtcSubscription: StompSubscription | null = null;
  private pollSubscription: StompSubscription | null = null;
  private whiteboardSubscription: StompSubscription | null = null;
  private isConnected = false;
  private meetingId: string;
  private onMessageReceived: (message: StompChatMessageResponse) => void;
  private onStatusChange?: (connected: boolean) => void;
  private onSignalReceived?: (signal: WebRTCSignal) => void;
  private onPollEventReceived?: (event: PollEventMessage) => void;
  private onWhiteboardEventReceived?: (event: WhiteboardEventMessage) => void;
  private httpPollTimer: ReturnType<typeof setInterval> | null = null;
  private lastSignalSeq = 0;
  private httpFallbackActive = false;
  private initialPollDone = false;
  private readyNotified = false;
  private seenSignalKeys: string[] = [];
  private seenSignalSet = new Set<string>();

  constructor(
    meetingId: string,
    onMessageReceived: (message: StompChatMessageResponse) => void,
    onStatusChange?: (connected: boolean) => void,
    onSignalReceived?: (signal: WebRTCSignal) => void,
    onPollEventReceived?: (event: PollEventMessage) => void,
    onWhiteboardEventReceived?: (event: WhiteboardEventMessage) => void
  ) {
    this.meetingId = meetingId;
    this.onMessageReceived = onMessageReceived;
    this.onStatusChange = onStatusChange;
    this.onSignalReceived = onSignalReceived;
    this.onPollEventReceived = onPollEventReceived;
    this.onWhiteboardEventReceived = onWhiteboardEventReceived;
  }

  public connect(authToken?: string) {
    if (typeof window === "undefined") return;

    // Start HTTP signaling polling fallback immediately so ngrok/single-port proxies still relay WebRTC
    this.startHttpSignalPolling();

    let brokerURL = process.env.NEXT_PUBLIC_WS_URL;
    if (!brokerURL) {
      const isLocal =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";

      if (isLocal) {
        brokerURL = "ws://localhost:8080/ws";
      } else {
        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        brokerURL = `${protocol}//${window.location.host}/ws`;
      }
    }

    const headers: Record<string, string> = {};
    if (authToken) {
      headers["Authorization"] = `Bearer ${authToken}`;
      headers["token"] = authToken;
    }

    this.client = new Client({
      brokerURL,
      connectHeaders: headers,
      reconnectDelay: 4000,
      heartbeatIncoming: 5000,
      heartbeatOutgoing: 5000,
      debug: () => {},
      onConnect: () => {
        this.isConnected = true;
        if (!this.readyNotified) {
          this.readyNotified = true;
          this.onStatusChange?.(true);
        }

        const chatTopic = `/topic/meetings/${this.meetingId}/messages`;
        this.chatSubscription =
          this.client?.subscribe(chatTopic, (msg: IMessage) => {
            try {
              const data: StompChatMessageResponse = JSON.parse(msg.body);
              this.onMessageReceived(data);
            } catch (err) {
              console.error("Failed to parse STOMP chat message", err);
            }
          }) || null;

        const webrtcTopic = `/topic/meetings/${this.meetingId}/webrtc`;
        this.webrtcSubscription =
          this.client?.subscribe(webrtcTopic, (msg: IMessage) => {
            try {
              const signal: WebRTCSignal = JSON.parse(msg.body);
              this.dispatchSignalDeduped(signal);
            } catch (err) {
              console.warn("Failed to parse WebRTC signal", err);
            }
          }) || null;

        if (this.onPollEventReceived) {
          const pollTopic = `/topic/meetings/${this.meetingId}/polls`;
          this.pollSubscription =
            this.client?.subscribe(pollTopic, (msg: IMessage) => {
              try {
                const event: PollEventMessage = JSON.parse(msg.body);
                this.onPollEventReceived?.(event);
              } catch (err) {
                console.warn("Failed to parse STOMP poll event", err);
              }
            }) || null;
        }

        if (this.onWhiteboardEventReceived) {
          const wbTopic = `/topic/meetings/${this.meetingId}/whiteboard`;
          this.whiteboardSubscription =
            this.client?.subscribe(wbTopic, (msg: IMessage) => {
              try {
                const event: WhiteboardEventMessage = JSON.parse(msg.body);
                this.onWhiteboardEventReceived?.(event);
              } catch (err) {
                console.warn("Failed to parse STOMP whiteboard event", err);
              }
            }) || null;
        }
      },
      onDisconnect: () => {
        this.isConnected = false;
        this.onStatusChange?.(false);
      },
      onStompError: (frame) => {
        console.warn("[STOMP Error]", frame.headers["message"]);
        this.isConnected = false;
        this.onStatusChange?.(false);
      },
      onWebSocketClose: () => {
        this.isConnected = false;
        this.onStatusChange?.(false);
      },
    });

    try {
      this.client.activate();
    } catch (err) {
      console.warn("Failed to activate STOMP client:", err);
    }
  }

  private dispatchSignalDeduped(signal: WebRTCSignal) {
    if (!signal || !this.onSignalReceived) return;
    if (signal.type === "offer" || signal.type === "answer") {
      const sdpKey = `${signal.type}|${signal.senderId}|${signal.targetId || "*"}|${(signal.sdp?.sdp || "").slice(0, 140)}`;
      if (this.seenSignalSet.has(sdpKey)) return;
      this.seenSignalSet.add(sdpKey);
      this.seenSignalKeys.push(sdpKey);
      if (this.seenSignalKeys.length > 200) {
        const oldest = this.seenSignalKeys.shift();
        if (oldest) this.seenSignalSet.delete(oldest);
      }
    }
    this.onSignalReceived(signal);
  }

  private startHttpSignalPolling() {
    if (this.httpPollTimer || !this.onSignalReceived) return;
    this.httpFallbackActive = true;

    const poll = async () => {
      if (!this.httpFallbackActive) return;
      if (this.initialPollDone && this.isConnected) return;

      try {
        const res = await fetch(
          `${getApiBaseUrl()}/meetings/${encodeURIComponent(this.meetingId)}/webrtc/signals?afterSeq=${this.lastSignalSeq}`
        );
        if (!res.ok) return;
        const json = await res.json();
        const items: HttpSignalEnvelope[] = json?.data || [];

        if (!this.initialPollDone) {
          for (const env of items) {
            if (env.seq > this.lastSignalSeq) {
              this.lastSignalSeq = env.seq;
            }
          }
          this.initialPollDone = true;
          if (!this.readyNotified) {
            this.readyNotified = true;
            this.onStatusChange?.(true);
          }
          return;
        }

        for (const env of items) {
          if (env.seq > this.lastSignalSeq) {
            this.lastSignalSeq = env.seq;
          }
          if (env.signal) {
            this.dispatchSignalDeduped(env.signal);
          }
        }
      } catch {
        if (!this.initialPollDone) {
          this.initialPollDone = true;
          if (!this.readyNotified) {
            this.readyNotified = true;
            this.onStatusChange?.(true);
          }
        }
      }
    };

    void poll();
    this.httpPollTimer = setInterval(poll, 800);
  }

  public sendMessage(payload: StompChatPayload) {
    if (this.client && this.isConnected) {
      const destination = `/app/meetings/${this.meetingId}/chat.send`;
      this.client.publish({
        destination,
        body: JSON.stringify({
          content: payload.content,
          participantId: payload.participantId || "guest-sender",
          messageType: payload.messageType || "TEXT",
        }),
      });
      return true;
    }
    return false;
  }

  public sendSignal(signal: WebRTCSignal) {
    if (this.client && this.isConnected) {
      const destination = `/app/meetings/${this.meetingId}/webrtc.signal`;
      this.client.publish({
        destination,
        body: JSON.stringify(signal),
      });
      return true;
    }

    fetch(`${getApiBaseUrl()}/meetings/${encodeURIComponent(this.meetingId)}/webrtc/signal`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(signal),
    }).catch(() => {});
    return true;
  }

  public sendWhiteboardEvent(event: WhiteboardEventMessage) {
    if (this.client && this.isConnected) {
      const destination = `/app/meetings/${this.meetingId}/whiteboard.event`;
      this.client.publish({
        destination,
        body: JSON.stringify(event),
      });
      return true;
    }

    fetch(`${getApiBaseUrl()}/meetings/${encodeURIComponent(this.meetingId)}/whiteboard/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(event),
    }).catch(() => {});
    return true;
  }

  public disconnect() {
    this.httpFallbackActive = false;
    if (this.httpPollTimer) {
      clearInterval(this.httpPollTimer);
      this.httpPollTimer = null;
    }
    if (this.chatSubscription) {
      this.chatSubscription.unsubscribe();
      this.chatSubscription = null;
    }
    if (this.webrtcSubscription) {
      this.webrtcSubscription.unsubscribe();
      this.webrtcSubscription = null;
    }
    if (this.pollSubscription) {
      this.pollSubscription.unsubscribe();
      this.pollSubscription = null;
    }
    if (this.whiteboardSubscription) {
      this.whiteboardSubscription.unsubscribe();
      this.whiteboardSubscription = null;
    }
    if (this.client) {
      this.client.deactivate();
      this.client = null;
    }
    this.isConnected = false;
    this.onStatusChange?.(false);
  }

  public getConnected(): boolean {
    return this.isConnected;
  }
}
