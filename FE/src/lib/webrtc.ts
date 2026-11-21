/**
 * MeetSpace WebRTC Peer-to-Peer Mesh Service
 * Connects meeting participants directly using WebRTC PeerConnections with STOMP/HTTP signaling.
 * Uses deterministic audio/video transceivers and Perfect Negotiation to prevent glare & m-line mismatch.
 */

export interface WebRTCSignal {
  type:
    | "user-joined"
    | "offer"
    | "answer"
    | "ice-candidate"
    | "user-left"
    | "media-state"
    | "raise-hand"
    | "mute-all"
    | "kick"
    | "room-lock";
  senderId: string;
  senderName?: string;
  targetId?: string; // Empty / undefined = broadcast to room
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  isMuted?: boolean;
  isCameraOff?: boolean;
  isHandRaised?: boolean;
  locked?: boolean;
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

  return { iceServers: servers, iceCandidatePoolSize: 4 };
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
  private makingOffer = new Map<string, boolean>();
  private settingRemoteAnswerPending = new Map<string, boolean>();
  private lastOfferSdp = new Map<string, string>();
  private lastAnswerSdp = new Map<string, string>();
  private lastJoinSentAt = 0;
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
   * Broadcast presence once per cooldown window to trigger peer offers
   */
  public join(force = false) {
    if (this.isDestroyed) return;
    const now = Date.now();
    if (!force && now - this.lastJoinSentAt < 1500) {
      return;
    }
    this.lastJoinSentAt = now;
    this.sendSignalFn({
      type: "user-joined",
      senderId: this.selfId,
      senderName: this.selfName,
    });
  }

  /**
   * Handle incoming signaling events from STOMP / HTTP relay
   */
  public async handleIncomingSignal(signal: WebRTCSignal) {
    if (this.isDestroyed) return;
    if (signal.senderId === this.selfId) return;
    if (signal.targetId && signal.targetId !== this.selfId) return;

    const senderId = signal.senderId;
    if (signal.senderName) {
      this.peerNames.set(senderId, signal.senderName);
    }

    try {
      switch (signal.type) {
        case "user-joined":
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

  private getOrCreatePeerConnection(
    peerId: string,
    peerName?: string,
    asInitiator = false
  ): RTCPeerConnection {
    const existing = this.peers.get(peerId);
    if (existing && existing.connectionState !== "closed" && existing.connectionState !== "failed") {
      return existing;
    }

    if (existing) {
      try {
        existing.close();
      } catch {}
      this.peers.delete(peerId);
    }

    if (peerName) {
      this.peerNames.set(peerId, peerName);
    }

    const pc = new RTCPeerConnection(buildIceServers());

    // Fixed m-line order (0: audio, 1: video) avoids SDP m-line mismatch even before camera/mic loads
    if (asInitiator) {
      const audioTrack = this.localStream?.getAudioTracks()[0] || null;
      const videoTrack = this.localStream?.getVideoTracks()[0] || null;
      pc.addTransceiver(audioTrack || "audio", {
        direction: "sendrecv",
        ...(audioTrack && this.localStream ? { streams: [this.localStream] } : {}),
      });
      pc.addTransceiver(videoTrack || "video", {
        direction: "sendrecv",
        ...(videoTrack && this.localStream ? { streams: [this.localStream] } : {}),
      });
    }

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

    pc.ontrack = (event) => {
      let stream = this.remoteStreams.get(peerId);
      if (!stream) {
        stream = event.streams[0] || new MediaStream();
        this.remoteStreams.set(peerId, stream);
      }
      if (!stream.getTracks().some((t) => t.id === event.track.id)) {
        stream.addTrack(event.track);
      }

      const notify = () => {
        if (this.isDestroyed) return;
        const current = this.remoteStreams.get(peerId);
        if (!current) return;
        // Pass fresh MediaStream wrapper so React useEffect([mediaStream]) sees new video tracks
        this.onRemoteStream(
          peerId,
          new MediaStream(current.getTracks()),
          this.peerNames.get(peerId) || peerName
        );
      };

      event.track.onunmute = notify;
      notify();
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

  private async attachLocalTracksToTransceivers(pc: RTCPeerConnection): Promise<boolean> {
    if (!this.localStream) return false;
    const audioTrack = this.localStream.getAudioTracks()[0] || null;
    const videoTrack = this.localStream.getVideoTracks()[0] || null;

    const transceivers = pc.getTransceivers();
    let attachedAudio = false;
    let attachedVideo = false;
    let needsRenegotiation = false;

    for (const t of transceivers) {
      const kind = t.receiver.track?.kind || t.sender.track?.kind;
      if (kind === "audio" && audioTrack && !attachedAudio) {
        attachedAudio = true;
        const hadNoTrack = !t.sender.track;
        if (t.sender.track?.id !== audioTrack.id) {
          await t.sender.replaceTrack(audioTrack).catch(() => {});
        }
        if (t.direction === "recvonly" || t.direction === "inactive") {
          t.direction = "sendrecv";
          needsRenegotiation = true;
        } else if (hadNoTrack && t.currentDirection && t.currentDirection !== "sendrecv" && t.currentDirection !== "sendonly") {
          needsRenegotiation = true;
        }
      } else if (kind === "video" && videoTrack && !attachedVideo) {
        attachedVideo = true;
        const hadNoTrack = !t.sender.track;
        if (t.sender.track?.id !== videoTrack.id) {
          await t.sender.replaceTrack(videoTrack).catch(() => {});
        }
        if (t.direction === "recvonly" || t.direction === "inactive") {
          t.direction = "sendrecv";
          needsRenegotiation = true;
        } else if (hadNoTrack && t.currentDirection && t.currentDirection !== "sendrecv" && t.currentDirection !== "sendonly") {
          needsRenegotiation = true;
        }
      }
    }

    return needsRenegotiation;
  }

  private async renegotiatePeer(peerId: string, pc: RTCPeerConnection) {
    if (this.isDestroyed || this.makingOffer.get(peerId) || pc.signalingState !== "stable") {
      return;
    }
    try {
      this.makingOffer.set(peerId, true);
      const offer = await pc.createOffer();
      if (pc.signalingState !== "stable") return;
      await pc.setLocalDescription(offer);
      const sdpObj = pc.localDescription
        ? { type: pc.localDescription.type, sdp: pc.localDescription.sdp }
        : offer;
      if (sdpObj.sdp) {
        this.lastOfferSdp.set(peerId, sdpObj.sdp);
      }
      this.sendSignalFn({
        type: "offer",
        senderId: this.selfId,
        senderName: this.selfName,
        targetId: peerId,
        sdp: sdpObj,
      });
    } catch {
      // Ignore transient renegotiation errors
    } finally {
      this.makingOffer.set(peerId, false);
    }
  }

  /**
   * Existing participant initiates call by sending an Offer (guarded against duplicate user-joined / glare)
   */
  private async initiateCall(peerId: string, peerName?: string) {
    const existing = this.peers.get(peerId);
    if (
      existing &&
      (existing.connectionState === "connected" ||
        existing.iceConnectionState === "connected" ||
        existing.iceConnectionState === "completed")
    ) {
      return;
    }

    const pc = this.getOrCreatePeerConnection(peerId, peerName, true);
    if (this.makingOffer.get(peerId) || pc.signalingState !== "stable") {
      return;
    }

    try {
      this.makingOffer.set(peerId, true);
      await this.attachLocalTracksToTransceivers(pc);
      const offer = await pc.createOffer();
      if (pc.signalingState !== "stable") return;
      await pc.setLocalDescription(offer);

      const sdpObj = pc.localDescription
        ? { type: pc.localDescription.type, sdp: pc.localDescription.sdp }
        : offer;

      if (sdpObj.sdp) {
        this.lastOfferSdp.set(peerId, sdpObj.sdp);
      }

      this.sendSignalFn({
        type: "offer",
        senderId: this.selfId,
        senderName: this.selfName,
        targetId: peerId,
        sdp: sdpObj,
      });
    } finally {
      this.makingOffer.set(peerId, false);
    }
  }

  /**
   * Handle incoming Offer with Perfect Negotiation glare resolution
   */
  private async handleOffer(peerId: string, sdp: RTCSessionDescriptionInit, peerName?: string) {
    const pc = this.getOrCreatePeerConnection(peerId, peerName, false);

    if (sdp.sdp && this.lastOfferSdp.get(peerId) === sdp.sdp && pc.signalingState === "stable") {
      return;
    }

    const isPolite = this.selfId < peerId;
    const isSettingAnswer = Boolean(this.settingRemoteAnswerPending.get(peerId));
    const readyForOffer =
      !this.makingOffer.get(peerId) &&
      (pc.signalingState === "stable" || isSettingAnswer);
    const offerCollision = !readyForOffer;

    if (!isPolite && offerCollision) {
      return;
    }

    if (offerCollision && isPolite && pc.signalingState !== "stable") {
      await pc.setLocalDescription({ type: "rollback" });
    }

    if (sdp.sdp) {
      this.lastOfferSdp.set(peerId, sdp.sdp);
    }

    await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    await this.attachLocalTracksToTransceivers(pc);
    await this.drainPendingCandidates(peerId, pc);

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    this.sendSignalFn({
      type: "answer",
      senderId: this.selfId,
      senderName: this.selfName,
      targetId: peerId,
      sdp: pc.localDescription
        ? { type: pc.localDescription.type, sdp: pc.localDescription.sdp }
        : answer,
    });
  }

  /**
   * Handle incoming Answer
   */
  private async handleAnswer(peerId: string, sdp: RTCSessionDescriptionInit) {
    const pc = this.peers.get(peerId);
    if (!pc) return;
    if (sdp.sdp && this.lastAnswerSdp.get(peerId) === sdp.sdp) return;
    if (pc.signalingState !== "have-local-offer") return;

    try {
      this.settingRemoteAnswerPending.set(peerId, true);
      if (sdp.sdp) {
        this.lastAnswerSdp.set(peerId, sdp.sdp);
      }
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      await this.drainPendingCandidates(peerId, pc);
    } finally {
      this.settingRemoteAnswerPending.set(peerId, false);
    }
  }

  private async drainPendingCandidates(peerId: string, pc: RTCPeerConnection) {
    const pending = this.pendingCandidates.get(peerId);
    if (pending && pending.length > 0) {
      for (const cand of pending) {
        await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      }
      this.pendingCandidates.delete(peerId);
    }
  }

  /**
   * Handle incoming ICE candidate
   */
  private async handleIceCandidate(peerId: string, candidate: RTCIceCandidateInit) {
    const pc = this.peers.get(peerId);
    if (pc && pc.remoteDescription && pc.remoteDescription.type) {
      await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
    } else {
      const pending = this.pendingCandidates.get(peerId) || [];
      pending.push(candidate);
      this.pendingCandidates.set(peerId, pending);
    }
  }

  /**
   * Update active tracks when user camera/mic becomes ready or toggles, renegotiating if a transceiver was recvonly
   */
  public updateLocalStream(newStream: MediaStream | null) {
    this.localStream = newStream;
    if (!newStream) return;

    this.peers.forEach((pc, peerId) => {
      if (pc.connectionState !== "closed" && pc.connectionState !== "failed") {
        void this.attachLocalTracksToTransceivers(pc).then((needsRenegotiation) => {
          if (needsRenegotiation) {
            void this.renegotiatePeer(peerId, pc);
          }
        });
      }
    });
  }

  /**
   * Clean up a disconnected peer
   */
  public removePeer(peerId: string) {
    const pc = this.peers.get(peerId);
    if (pc) {
      try {
        pc.close();
      } catch {}
      this.peers.delete(peerId);
    }
    this.remoteStreams.delete(peerId);
    this.pendingCandidates.delete(peerId);
    this.makingOffer.delete(peerId);
    this.settingRemoteAnswerPending.delete(peerId);
    this.lastOfferSdp.delete(peerId);
    this.lastAnswerSdp.delete(peerId);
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
    this.makingOffer.clear();
    this.settingRemoteAnswerPending.clear();
    this.lastOfferSdp.clear();
    this.lastAnswerSdp.clear();
  }
}
