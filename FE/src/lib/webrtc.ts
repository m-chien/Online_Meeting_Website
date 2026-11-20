/**
 * MeetSpace WebRTC Peer-to-Peer Mesh Service
 * Connects meeting participants directly using WebRTC PeerConnections with STOMP signaling.
 * Enables zero-latency bidirectional Webcam Video and HD Audio streaming.
 */

export interface WebRTCSignal {
  type: "user-joined" | "offer" | "answer" | "ice-candidate" | "user-left";
  senderId: string;
  senderName?: string;
  targetId?: string; // Empty / undefined = broadcast to room
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
}

export type ConnectionHealth = "connecting" | "connected" | "reconnecting" | "disconnected";

export function buildIceServers(): RTCConfiguration {
  const servers: RTCIceServer[] = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
    { urls: "stun:stun4.l.google.com:19302" },
  ];

  const turnUrlsRaw =
    process.env.NEXT_PUBLIC_TURN_URLS || process.env.NEXT_PUBLIC_TURN_URL || "";
  const turnUsername = process.env.NEXT_PUBLIC_TURN_USERNAME || "";
  const turnCredential = process.env.NEXT_PUBLIC_TURN_CREDENTIAL || "";

  if (turnUrlsRaw.trim()) {
    const urls = turnUrlsRaw
      .split(",")
      .map((u) => u.trim())
      .filter(Boolean);
    if (urls.length > 0) {
      servers.push({
        urls,
        ...(turnUsername ? { username: turnUsername } : {}),
        ...(turnCredential ? { credential: turnCredential } : {}),
      });
    }
  }

  return { iceServers: servers };
}

export const ICE_SERVERS: RTCConfiguration = buildIceServers();

export class WebRTCMeetingService {
  private meetingId: string;
  private selfId: string;
  private selfName: string;
  private localStream: MediaStream | null = null;
  private sendSignalFn: (signal: WebRTCSignal) => void;
  private onRemoteStream: (peerId: string, stream: MediaStream, peerName?: string) => void;
  private onRemoteStreamRemoved: (peerId: string) => void;
  private onConnectionHealthChange?: (health: ConnectionHealth) => void;

  private peers = new Map<string, RTCPeerConnection>();
  private peerNames = new Map<string, string>();
  private remoteStreams = new Map<string, MediaStream>();
  private pendingCandidates = new Map<string, RTCIceCandidateInit[]>();
  private isDestroyed = false;

  constructor(
    meetingId: string,
    selfId: string,
    selfName: string,
    localStream: MediaStream | null,
    sendSignalFn: (signal: WebRTCSignal) => void,
    onRemoteStream: (peerId: string, stream: MediaStream, peerName?: string) => void,
    onRemoteStreamRemoved: (peerId: string) => void,
    onConnectionHealthChange?: (health: ConnectionHealth) => void
  ) {
    this.meetingId = meetingId;
    this.selfId = selfId;
    this.selfName = selfName;
    this.localStream = localStream;
    this.sendSignalFn = sendSignalFn;
    this.onRemoteStream = onRemoteStream;
    this.onRemoteStreamRemoved = onRemoteStreamRemoved;
    this.onConnectionHealthChange = onConnectionHealthChange;
  }

  /**
   * Broadcast presence to notify existing participants to initiate peer connections
   */
  public join() {
    if (this.isDestroyed) return;
    this.sendSignalFn({
      type: "user-joined",
      senderId: this.selfId,
      senderName: this.selfName,
    });
  }

  /**
   * Process incoming WebRTC signaling messages from STOMP
   */
  public async handleIncomingSignal(signal: WebRTCSignal) {
    if (this.isDestroyed) return;

    // Ignore signals sent by self
    if (signal.senderId === this.selfId) return;

    // Ignore signals addressed to someone else
    if (signal.targetId && signal.targetId !== this.selfId) return;

    const senderId = signal.senderId;
    if (signal.senderName) {
      this.peerNames.set(senderId, signal.senderName);
    }

    try {
      switch (signal.type) {
        case "user-joined":
          // A new peer joined. The existing peer initiates the call (Offer).
          await this.initiateCall(senderId, signal.senderName);
          break;

        case "offer":
          if (signal.sdp) {
            await this.handleOffer(senderId, signal.sdp, signal.senderName);
          }
          break;

        case "answer":
          if (signal.sdp) {
            await this.handleAnswer(senderId, signal.sdp);
          }
          break;

        case "ice-candidate":
          if (signal.candidate) {
            await this.handleIceCandidate(senderId, signal.candidate);
          }
          break;

        case "user-left":
          this.removePeer(senderId);
          break;
      }
    } catch (err) {
      console.warn(`[WebRTC] Error handling signal "${signal.type}" from ${senderId}:`, err);
    }
  }

  /**
   * Create RTCPeerConnection for a remote peer with ICE candidate handlers and track listeners
   */
  private createPeerConnection(peerId: string, peerName?: string): RTCPeerConnection {
    // If peer connection already exists, return it
    const existing = this.peers.get(peerId);
    if (existing && existing.connectionState !== "closed") {
      return existing;
    }

    if (peerName) {
      this.peerNames.set(peerId, peerName);
    }

    const pc = new RTCPeerConnection(buildIceServers());

    // Add local tracks to outgoing peer connection
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => {
        if (this.localStream) {
          pc.addTrack(track, this.localStream);
        }
      });
    }

    // ICE candidate gathering
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendSignalFn({
          type: "ice-candidate",
          senderId: this.selfId,
          senderName: this.selfName,
          targetId: peerId,
          candidate: event.candidate.toJSON(),
        });
      }
    };

    // Remote audio/video tracks incoming
    pc.ontrack = (event) => {
      let stream = this.remoteStreams.get(peerId);
      if (!stream) {
        stream = event.streams[0] || new MediaStream();
        this.remoteStreams.set(peerId, stream);
      } else {
        // Ensure track is present in existing stream
        if (!stream.getTracks().some((t) => t.id === event.track.id)) {
          stream.addTrack(event.track);
        }
      }

      this.onRemoteStream(peerId, stream, this.peerNames.get(peerId) || peerName);
    };

    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === "disconnected") {
        this.onConnectionHealthChange?.("reconnecting");
      } else if (pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") {
        this.onConnectionHealthChange?.("connected");
      } else if (pc.iceConnectionState === "failed") {
        this.onConnectionHealthChange?.("disconnected");
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed" || pc.connectionState === "closed") {
        this.onConnectionHealthChange?.("disconnected");
        this.removePeer(peerId);
      } else if (pc.connectionState === "disconnected") {
        this.onConnectionHealthChange?.("reconnecting");
      } else if (pc.connectionState === "connected") {
        this.onConnectionHealthChange?.("connected");
      }
    };

    this.peers.set(peerId, pc);
    return pc;
  }

  /**
   * Existing participant initiates call by sending an Offer
   */
  private async initiateCall(peerId: string, peerName?: string) {
    const pc = this.createPeerConnection(peerId, peerName);

    const offer = await pc.createOffer({
      offerToReceiveAudio: true,
      offerToReceiveVideo: true,
    });
    await pc.setLocalDescription(offer);

    this.sendSignalFn({
      type: "offer",
      senderId: this.selfId,
      senderName: this.selfName,
      targetId: peerId,
      sdp: pc.localDescription ? { type: pc.localDescription.type, sdp: pc.localDescription.sdp } : offer,
    });
  }

  /**
   * Handle incoming Offer, create and return Answer
   */
  private async handleOffer(peerId: string, sdp: RTCSessionDescriptionInit, peerName?: string) {
    const pc = this.createPeerConnection(peerId, peerName);

    await pc.setRemoteDescription(new RTCSessionDescription(sdp));

    // Drain queued ICE candidates
    const pending = this.pendingCandidates.get(peerId);
    if (pending && pending.length > 0) {
      for (const cand of pending) {
        await pc.addIceCandidate(new RTCIceCandidate(cand));
      }
      this.pendingCandidates.delete(peerId);
    }

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    this.sendSignalFn({
      type: "answer",
      senderId: this.selfId,
      senderName: this.selfName,
      targetId: peerId,
      sdp: pc.localDescription ? { type: pc.localDescription.type, sdp: pc.localDescription.sdp } : answer,
    });
  }

  /**
   * Handle incoming Answer
   */
  private async handleAnswer(peerId: string, sdp: RTCSessionDescriptionInit) {
    const pc = this.peers.get(peerId);
    if (!pc) return;

    if (pc.signalingState === "have-local-offer") {
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));

      // Drain queued ICE candidates
      const pending = this.pendingCandidates.get(peerId);
      if (pending && pending.length > 0) {
        for (const cand of pending) {
          await pc.addIceCandidate(new RTCIceCandidate(cand));
        }
        this.pendingCandidates.delete(peerId);
      }
    }
  }

  /**
   * Handle incoming ICE candidate
   */
  private async handleIceCandidate(peerId: string, candidate: RTCIceCandidateInit) {
    const pc = this.peers.get(peerId);
    if (pc && pc.remoteDescription && pc.remoteDescription.type) {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    } else {
      const pending = this.pendingCandidates.get(peerId) || [];
      pending.push(candidate);
      this.pendingCandidates.set(peerId, pending);
    }
  }

  /**
   * Update active tracks when user toggles webcam / mic or switches to screen share
   */
  public updateLocalStream(newStream: MediaStream | null) {
    this.localStream = newStream;
    if (!newStream) return;

    const audioTrack = newStream.getAudioTracks()[0];
    const videoTrack = newStream.getVideoTracks()[0];

    this.peers.forEach((pc) => {
      pc.getSenders().forEach((sender) => {
        if (sender.track?.kind === "audio" && audioTrack) {
          sender.replaceTrack(audioTrack).catch(() => {});
        } else if (sender.track?.kind === "video" && videoTrack) {
          sender.replaceTrack(videoTrack).catch(() => {});
        }
      });
    });
  }

  /**
   * Clean up a disconnected peer
   */
  public removePeer(peerId: string) {
    const pc = this.peers.get(peerId);
    if (pc) {
      pc.close();
      this.peers.delete(peerId);
    }
    this.remoteStreams.delete(peerId);
    this.pendingCandidates.delete(peerId);
    this.onRemoteStreamRemoved(peerId);
  }

  /**
   * Teardown all peer connections and release media resources
   */
  public destroy() {
    this.isDestroyed = true;

    try {
      this.sendSignalFn({
        type: "user-left",
        senderId: this.selfId,
        senderName: this.selfName,
      });
    } catch {}

    this.peers.forEach((pc) => {
      try {
        pc.close();
      } catch {}
    });
    this.peers.clear();
    this.remoteStreams.clear();
    this.pendingCandidates.clear();
  }
}

