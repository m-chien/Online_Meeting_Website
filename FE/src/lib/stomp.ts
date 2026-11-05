"use client";

import { Client, IMessage, StompSubscription } from "@stomp/stompjs";

export interface StompChatPayload {
  content: string;
  participantId?: string;
  messageType?: "TEXT" | "EMOJI" | "CODE" | "SYSTEM";
}

export interface StompChatMessageResponse {
  id: string;
  meetingId: string;
  sender?: {
    id: string;
    displayName: string;
    role: string;
    avatarUrl?: string;
  };
  content: string;
  messageType: string;
  sentAt: string;
}

export class MeetingStompService {
  private client: Client | null = null;
  private subscription: StompSubscription | null = null;
  private isConnected = false;
  private meetingId: string;
  private onMessageReceived: (message: StompChatMessageResponse) => void;
  private onStatusChange?: (connected: boolean) => void;

  constructor(
    meetingId: string,
    onMessageReceived: (message: StompChatMessageResponse) => void,
    onStatusChange?: (connected: boolean) => void
  ) {
    this.meetingId = meetingId;
    this.onMessageReceived = onMessageReceived;
    this.onStatusChange = onStatusChange;
  }

  public connect(authToken?: string) {
    if (typeof window === "undefined") return;

    // Determine backend host from location or localhost:8080
    const host = window.location.hostname || "localhost";
    const port = "8080";
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const brokerURL = `${protocol}//${host}:${port}/ws`;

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
      debug: (str) => {
        if (process.env.NODE_ENV !== "production") {
          // console.debug("[STOMP]", str);
        }
      },
      onConnect: () => {
        this.isConnected = true;
        this.onStatusChange?.(true);

        // Subscribe to meeting broadcast topic
        const topic = `/topic/meetings/${this.meetingId}/messages`;
        this.subscription = this.client?.subscribe(topic, (msg: IMessage) => {
          try {
            const data: StompChatMessageResponse = JSON.parse(msg.body);
            this.onMessageReceived(data);
          } catch (err) {
            console.error("Failed to parse STOMP chat message", err);
          }
        }) || null;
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

  public disconnect() {
    if (this.subscription) {
      this.subscription.unsubscribe();
      this.subscription = null;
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

