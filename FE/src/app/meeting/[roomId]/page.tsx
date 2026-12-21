"use client";

import * as React from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { MeetingHeader } from "@/components/meeting/meeting-header";
import { VideoGrid } from "@/components/meeting/video-grid";
import { MeetingControls } from "@/components/meeting/meeting-controls";
import { ParticipantsPanel } from "@/components/meeting/participants-panel";
import { MeetingChatPanel } from "@/components/meeting/meeting-chat-panel";
import { MeetingInfoPanel } from "@/components/meeting/meeting-info-panel";
import { MeetingPollsPanel } from "@/components/meeting/meeting-polls-panel";
import { MeetingWhiteboard } from "@/components/meeting/meeting-whiteboard";
import {
  Participant,
  ChatMessage,
  PollItem,
  PollEventMessage,
  WhiteboardElement,
  WhiteboardEventMessage,
} from "@/types";
import { MeetingStompService, StompChatMessageResponse } from "@/lib/stomp";
import { WebRTCMeetingService, WebRTCSignal } from "@/lib/webrtc";
import {
  getApiBaseUrl,
  meetingApi,
  chatApi,
  pollApi,
  whiteboardApi,
  participantApi,
  recordingsApi,
  ApiChatMessage,
  ApiParticipant,
} from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { useActiveMeeting } from "@/lib/active-meeting";
import { normalizeRoomCode } from "@/lib/utils";
import { Button } from "@/components/ui/button";

function MeetingRoomInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { t, isVietnamese } = useLanguage();
  const {
    activeMeeting,
    enterMeeting,
    minimizeMeeting,
    clearActiveMeeting,
    endOrLeaveActiveMeeting,
  } = useActiveMeeting();

  const roomId = (params?.roomId as string) || "msp-849-102";
  const customTitle = searchParams.get("title");
  const initMic = searchParams.get("mic") === "false";
  const initCam = searchParams.get("cam") === "false";
  const displayName = searchParams.get("name") || (isVietnamese ? "Thành viên" : "Participant");

  const [meetingTitle, setMeetingTitle] = React.useState(
    customTitle || roomId
  );
  const [meetingMongoId, setMeetingMongoId] = React.useState<string | null>(null);
  const [participantId, setParticipantId] = React.useState<string | null>(null);
  const [joinSettled, setJoinSettled] = React.useState(false);
  const [mediaSettled, setMediaSettled] = React.useState(false);
  const joinedKeyRef = React.useRef<string | null>(null);

  // Media Stream States (Real WebRTC Webcam, Mic & Screen Share)
  const [localStream, setLocalStream] = React.useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = React.useState<MediaStream | null>(null);
  const [mediaError, setMediaError] = React.useState<string | null>(null);

  // Audio speaking detector refs
  const audioContextRef = React.useRef<AudioContext | null>(null);
  const analyserRef = React.useRef<AnalyserNode | null>(null);
  const animFrameRef = React.useRef<number | null>(null);

  // Conference state
  const [isMuted, setIsMuted] = React.useState(initMic);
  const [isCameraOff, setIsCameraOff] = React.useState(initCam);
  const [isScreenSharing, setIsScreenSharing] = React.useState(false);
  const [remoteScreenSharer, setRemoteScreenSharer] = React.useState<{
    peerId: string;
    name: string;
  } | null>(null);
  const [isHandRaised, setIsHandRaised] = React.useState(false);
  const [layoutMode, setLayoutMode] = React.useState<"gallery" | "speaker">("gallery");
  const [activePanel, setActivePanel] = React.useState<"participants" | "chat" | "polls" | "info" | null>(null);
  const [isWhiteboardOpen, setIsWhiteboardOpen] = React.useState(false);
  const [whiteboardElements, setWhiteboardElements] = React.useState<WhiteboardElement[]>([]);
  const [whiteboardNotice, setWhiteboardNotice] = React.useState<string | null>(null);
  const [polls, setPolls] = React.useState<PollItem[]>([]);
  const [unreadChatCount, setUnreadChatCount] = React.useState(0);
  const [clientPeerId, setClientPeerId] = React.useState<string>("");
  const activePanelRef = React.useRef(activePanel);
  React.useEffect(() => {
    activePanelRef.current = activePanel;
  }, [activePanel]);
  const [pinnedId, setPinnedId] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [durationSeconds, setDurationSeconds] = React.useState(0);
  const [toastMessage, setToastMessage] = React.useState<string | null>(
    isVietnamese ? "Đang kết nối luồng Media & WebSocket STOMP..." : "Connecting to media cluster & STOMP..."
  );
  const [stompConnected, setStompConnected] = React.useState(false);
  const [remoteStreams, setRemoteStreams] = React.useState<Record<string, MediaStream>>({});
  const webrtcServiceRef = React.useRef<WebRTCMeetingService | null>(null);
  const clientPeerIdRef = React.useRef<string>("");

  React.useEffect(() => {
    if (!clientPeerIdRef.current) {
      const generated = `peer-${
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID().slice(0, 8)
          : Math.random().toString(36).slice(2, 10)
      }`;
      clientPeerIdRef.current = generated;
      setClientPeerId(generated);
    }
  }, []);

  // Recording state
  const [isRecording, setIsRecording] = React.useState(false);
  const [recDuration, setRecDuration] = React.useState(0);
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const recordedChunksRef = React.useRef<Blob[]>([]);
  const recTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const recStartedAtRef = React.useRef<number>(0);
  const recordingCaptureStreamRef = React.useRef<MediaStream | null>(null);
  const recordingSourceStreamRef = React.useRef<MediaStream | null>(null);
  const recordingAudioContextRef = React.useRef<AudioContext | null>(null);

  // Waiting room & boundary states
  const [isInWaitingRoom, setIsInWaitingRoom] = React.useState(false);
  const [waitingParticipants, setWaitingParticipants] = React.useState<Participant[]>([]);
  const [roomIssue, setRoomIssue] = React.useState<
    "none" | "not_found" | "not_started" | "ended" | "full" | "rejected" | "locked" | "kicked"
  >("none");
  const [scheduledStartAtIso, setScheduledStartAtIso] = React.useState<string | null>(null);
  const [countdownNowMs, setCountdownNowMs] = React.useState<number>(() => Date.now());
  const [networkStatus, setNetworkStatus] = React.useState<"ok" | "reconnecting" | "reconnected">("ok");
  const [isRoomLocked, setIsRoomLocked] = React.useState(false);
  const [isHost, setIsHost] = React.useState(false);
  const [transportProvider, setTransportProvider] = React.useState<string>("WEBRTC_MESH");

  const isConflictingActiveRoom = Boolean(
    activeMeeting &&
      normalizeRoomCode(activeMeeting.roomId).toLowerCase() !==
        normalizeRoomCode(roomId).toLowerCase()
  );

  const localStreamRef = React.useRef<MediaStream | null>(null);
  const screenStreamRef = React.useRef<MediaStream | null>(null);
  const mediaStateRef = React.useRef({
    isMuted: initMic,
    isCameraOff: initCam,
    isHandRaised: false,
    isScreenSharing: false,
  });

  React.useEffect(() => {
    localStreamRef.current = localStream;
  }, [localStream]);

  React.useEffect(() => {
    screenStreamRef.current = screenStream;
  }, [screenStream]);

  React.useEffect(() => {
    mediaStateRef.current = { isMuted, isCameraOff, isHandRaised, isScreenSharing };
  }, [isMuted, isCameraOff, isHandRaised, isScreenSharing]);

  // Participants (only real self initially; remote peers load from MongoDB)
  const [participants, setParticipants] = React.useState<Participant[]>([
    {
      id: "user-current",
      name: displayName,
      email: "",
      role: "Host",
      isMuted: initMic,
      isCameraOff: initCam,
      isSpeaking: false,
      isHandRaised: false,
    },
  ]);

  // 1. Fetch meeting title, status, and MongoDB id from backend
  React.useEffect(() => {
    if (!roomId || isConflictingActiveRoom) return;
    let active = true;

    const applyMeetingMeta = (m: {
      id?: string;
      title?: string;
      locked?: boolean;
      status?: string;
      scheduledStartAt?: string;
    }) => {
      if (m.title) setMeetingTitle(m.title);
      if (m.id) setMeetingMongoId(m.id);
      setIsRoomLocked(Boolean(m.locked));
      if (m.scheduledStartAt) setScheduledStartAtIso(m.scheduledStartAt);

      if (m.status === "ENDED" || m.status === "CANCELLED") {
        setRoomIssue("ended");
      } else if (
        m.status === "SCHEDULED" &&
        m.scheduledStartAt &&
        new Date(m.scheduledStartAt).getTime() > Date.now() + 2000
      ) {
        setRoomIssue("not_started");
      }
    };

    meetingApi
      .getMeetingByCode(roomId)
      .then((m) => {
        if (!active || !m) return;
        applyMeetingMeta(m);
      })
      .catch((err: unknown) => {
        meetingApi
          .getMeetingById(roomId)
          .then((m) => {
            if (!active || !m) return;
            applyMeetingMeta(m);
          })
          .catch((err2: unknown) => {
            if (!active) return;
            const msg = `${err instanceof Error ? err.message : ""} ${err2 instanceof Error ? err2.message : ""}`.toLowerCase();
            if (msg.includes("404") || msg.includes("not found") || msg.includes("không tìm thấy")) {
              setRoomIssue("not_found");
            }
          });
      });

    return () => {
      active = false;
    };
  }, [roomId, isConflictingActiveRoom]);

  // Live countdown when scheduled meeting hasn't reached its start time yet -> auto-enter at start time
  React.useEffect(() => {
    if (roomIssue !== "not_started" || !scheduledStartAtIso) return;
    const targetMs = new Date(scheduledStartAtIso).getTime();
    if (Number.isNaN(targetMs)) return;

    const timer = window.setInterval(() => {
      const now = Date.now();
      setCountdownNowMs(now);
      if (now >= targetMs) {
        window.clearInterval(timer);
        joinedKeyRef.current = null;
        setJoinSettled(false);
        setRoomIssue("none");
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [roomIssue, scheduledStartAtIso]);

  // Register active meeting session while inside this room
  React.useEffect(() => {
    if (isConflictingActiveRoom || !joinSettled) return;
    if (roomIssue === "none") {
      enterMeeting({
        roomId,
        meetingMongoId: meetingMongoId || undefined,
        title: meetingTitle,
        displayName,
        isHost,
        participantId: participantId || undefined,
      });
    } else if (roomIssue === "ended" || roomIssue === "kicked") {
      clearActiveMeeting();
    }
  }, [
    isConflictingActiveRoom,
    joinSettled,
    roomIssue,
    roomId,
    meetingMongoId,
    meetingTitle,
    displayName,
    isHost,
    participantId,
    enterMeeting,
    clearActiveMeeting,
  ]);

  // Browser online/offline connectivity banner
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const onOffline = () => setNetworkStatus("reconnecting");
    const onOnline = () => {
      setNetworkStatus("reconnected");
      window.setTimeout(() => setNetworkStatus("ok"), 3200);
    };
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  // 2. Join meeting API to get Participant ID & LiveKit credentials (deduped for StrictMode)
  React.useEffect(() => {
    if (!roomId || roomIssue !== "none" || isConflictingActiveRoom) return;
    const joinKey = `${roomId}:${displayName}`;
    if (joinedKeyRef.current === joinKey) return;
    joinedKeyRef.current = joinKey;

    meetingApi
      .joinMeeting(roomId, { displayName })
      .then((res) => {
        if (res?.participant?.id) {
          setParticipantId(res.participant.id);
          setIsHost(
            res.participant.role === "HOST" || res.participant.role === "CO_HOST"
          );
          if (res.connection?.provider) {
            setTransportProvider(res.connection.provider);
          }
          if (res.participant.status === "WAITING") {
            setIsInWaitingRoom(true);
          }
        }
      })
      .catch((err: unknown) => {
        const msg = (err instanceof Error ? err.message : String(err || "")).toLowerCase();
        if (msg.includes("not_started") || msg.includes("chưa tới giờ")) {
          setRoomIssue("not_started");
        } else if (msg.includes("locked") || msg.includes("khóa")) {
          setRoomIssue("locked");
        } else if (msg.includes("full") || msg.includes("đầy") || msg.includes("capacity")) {
          setRoomIssue("full");
        } else if (msg.includes("ended") || msg.includes("kết thúc") || msg.includes("closed") || msg.includes("hết thời gian")) {
          setRoomIssue("ended");
        } else if (msg.includes("rejected") || msg.includes("từ chối")) {
          setRoomIssue("rejected");
        }
      })
      .finally(() => {
        setJoinSettled(true);
      });
  }, [roomId, displayName, roomIssue, isConflictingActiveRoom]);

  // 3. Request Real Webcam & Microphone on mount (with automatic audio-only fallback)
  React.useEffect(() => {
    if (isConflictingActiveRoom || roomIssue !== "none") return;
    let active = true;
    const settleTimer = window.setTimeout(() => {
      if (active) setMediaSettled(true);
    }, 1800);

    async function initUserMedia() {
      if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        const unsupportedMsg = isVietnamese
          ? "Trình duyệt chưa hỗ trợ WebRTC camera/micro. Khuyên dùng Chrome, Edge hoặc Safari phiên bản mới."
          : "This browser does not support camera/microphone access. Please use a modern Chrome, Edge, or Safari.";
        setMediaError(unsupportedMsg);
        setToastMessage(unsupportedMsg);
        if (active) setMediaSettled(true);
        return;
      }

      try {
        let stream: MediaStream;
        let audioOnlyFallback = false;

        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              facingMode: "user",
            },
            audio: true,
          });
        } catch (camErr) {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              audio: true,
              video: false,
            });
            audioOnlyFallback = true;
          } catch {
            throw camErr;
          }
        }

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        // Apply initial mic/camera preferences
        if (initMic) {
          stream.getAudioTracks().forEach((t) => (t.enabled = false));
        }
        if (initCam) {
          stream.getVideoTracks().forEach((t) => (t.enabled = false));
        }

        if (audioOnlyFallback) {
          setIsCameraOff(true);
          setParticipants((prev) =>
            prev.map((p) => (p.id === "user-current" ? { ...p, isCameraOff: true } : p))
          );
        }

        localStreamRef.current = stream;
        setLocalStream(stream);
        setMediaSettled(true);
        setMediaError(null);
        setToastMessage(
          audioOnlyFallback
            ? isVietnamese
              ? "Đã kết nối Micro (chưa tìm thấy Camera, dùng chế độ âm thanh)."
              : "Microphone connected (no camera detected, audio-only mode)."
            : isVietnamese
            ? "Đã kết nối Camera & Micro thành công."
            : "Camera & Microphone connected."
        );

        // Set up Web Audio API to detect real mic speaking volume
        if (stream.getAudioTracks().length > 0) {
          try {
            const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
            audioContextRef.current = audioCtx;
            const source = audioCtx.createMediaStreamSource(stream);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            analyserRef.current = analyser;

            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            const checkVolume = () => {
              if (!analyserRef.current) return;
              analyserRef.current.getByteFrequencyData(dataArray);
              let sum = 0;
              for (let i = 0; i < dataArray.length; i++) {
                sum += dataArray[i];
              }
              const average = sum / dataArray.length;
              const speaking = average > 25 && !mediaStateRef.current.isMuted;

              setParticipants((prev) =>
                prev.map((p) =>
                  p.id === "user-current" ? { ...p, isSpeaking: speaking } : p
                )
              );

              animFrameRef.current = requestAnimationFrame(checkVolume);
            };

            animFrameRef.current = requestAnimationFrame(checkVolume);
          } catch {
            // Ignore AudioContext setup fallback
          }
        }
      } catch (err: unknown) {
        const errName = (err as { name?: string })?.name || "";
        let friendlyError = isVietnamese
          ? "Không thể truy cập camera/micro, chuyển sang chế độ Avatar."
          : "Camera/Mic unavailable, using Avatar fallback.";

        if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
          friendlyError = isVietnamese
            ? "Quyền Camera/Micro đang bị chặn. Hãy mở biểu tượng ổ khóa trên thanh địa chỉ để cấp quyền."
            : "Camera/Microphone permission denied. Please allow access in your browser site settings.";
        } else if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
          friendlyError = isVietnamese
            ? "Không tìm thấy thiết bị Camera hoặc Micro. Bạn vẫn có thể nghe và chat trong phòng."
            : "No Camera or Microphone device detected. You can still listen and chat.";
        } else if (errName === "NotReadableError" || errName === "TrackStartError") {
          friendlyError = isVietnamese
            ? "Camera/Micro đang được ứng dụng khác sử dụng. Hãy đóng ứng dụng đó rồi thử lại."
            : "Camera or Microphone is currently in use by another application.";
        }

        setMediaError(friendlyError);
        setToastMessage(friendlyError);
        if (active) setMediaSettled(true);
      }
    }

    initUserMedia();

    return () => {
      active = false;
      window.clearTimeout(settleTimer);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, [initCam, initMic, isVietnamese, isConflictingActiveRoom, roomIssue]);

  // Clean up media tracks ONLY on page unmount (never when screenStream or localStream updates!)
  React.useEffect(() => {
    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Notify backend with keepalive when desktop tab/window actually closes (avoid mobile pagehide false-leaves)
  React.useEffect(() => {
    if (!participantId) return;
    const targetRoomKey = meetingMongoId || roomId;

    const handleBeforeUnload = () => {
      try {
        const token =
          typeof window !== "undefined"
            ? window.localStorage.getItem("meetspace_access_token")
            : null;
        fetch(
          `${getApiBaseUrl()}/meetings/${encodeURIComponent(targetRoomKey)}/participants/leave?participantId=${encodeURIComponent(participantId)}`,
          {
            method: "POST",
            keepalive: true,
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          }
        ).catch(() => {});
      } catch {
        // Ignore network errors during tab teardown
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [meetingMongoId, roomId, participantId]);

  // 4. Real STOMP WebSocket Connection for In-Meeting Chat
  const stompServiceRef = React.useRef<MeetingStompService | null>(null);

  React.useEffect(() => {
    if (!joinSettled || !mediaSettled || roomIssue !== "none" || isConflictingActiveRoom) return;
    const targetRoomKey = meetingMongoId || roomId;

    const handleNewStompMessage = (msg: StompChatMessageResponse) => {
      const senderPid = msg.sender?.participantId || msg.sender?.id || "sender";
      const isCurrentUser =
        msg.sender?.displayName === displayName ||
        (participantId && senderPid === participantId);

      const mapped: ChatMessage = {
        id: msg.id || `msg-${Date.now()}`,
        senderId: senderPid,
        senderName: msg.sender?.displayName || "Participant",
        senderAvatar: msg.sender?.avatarUrl,
        content: msg.content,
        timestamp: msg.sentAt
          ? new Date(msg.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          : new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        isCurrentUser: !!isCurrentUser,
        attachment: msg.attachment
          ? {
              id: msg.attachment.id,
              name: msg.attachment.name,
              size: msg.attachment.size,
              type: msg.attachment.contentType,
              url: msg.attachment.url,
              isImage: msg.attachment.image,
            }
          : undefined,
      };

      setMessages((prev) => {
        if (prev.some((m) => m.id === mapped.id)) return prev;
        // Replace matching optimistic text message if server echoed back our message
        if (mapped.isCurrentUser && !mapped.attachment) {
          const optIdx = prev.findIndex(
            (m) => m.id.startsWith("opt-") && m.content === mapped.content
          );
          if (optIdx !== -1) {
            const copy = [...prev];
            copy[optIdx] = mapped;
            return copy;
          }
        }
        return [...prev, mapped];
      });

      if (!isCurrentUser && activePanelRef.current !== "chat") {
        setUnreadChatCount((c) => c + 1);
      }
    };

    const handlePollEvent = (event: PollEventMessage) => {
      if (!event?.poll) return;
      setPolls((prev) => {
        const exists = prev.some((p) => p.id === event.poll.id);
        if (exists) {
          return prev.map((p) => (p.id === event.poll.id ? event.poll : p));
        }
        return [event.poll, ...prev];
      });
      if (event.type === "CREATED") {
        setToastMessage(
          isVietnamese
            ? `Bình chọn mới: "${event.poll.question}"`
            : `New poll: "${event.poll.question}"`
        );
      }
    };

    const handleWhiteboardEvent = (event: WhiteboardEventMessage) => {
      if (!event?.type) return;
      if (event.type === "ADD" && event.element) {
        const incoming = event.element;
        setWhiteboardElements((prev) =>
          prev.some((el) => el.id === incoming.id) ? prev : [...prev, incoming]
        );
        if (event.senderName && event.senderId !== (participantId || clientPeerIdRef.current)) {
          setWhiteboardNotice(
            isVietnamese
              ? `${event.senderName} đang vẽ trên bảng trắng...`
              : `${event.senderName} is drawing...`
          );
        }
      } else if (event.type === "UNDO" && event.elementId) {
        setWhiteboardElements((prev) => prev.filter((el) => el.id !== event.elementId));
      } else if (event.type === "CLEAR") {
        setWhiteboardElements([]);
        setWhiteboardNotice(
          isVietnamese
            ? `${event.senderName || "Thành viên"} đã xóa bảng trắng`
            : `${event.senderName || "A participant"} cleared the whiteboard`
        );
      }
    };

    const myId = participantId || clientPeerIdRef.current;

    const handleWebRTCSignal = (signal: WebRTCSignal) => {
      if (signal.senderId === myId) return;
      if (signal.targetId && signal.targetId !== myId) return;

      if (signal.type === "media-state") {
        setParticipants((prev) =>
          prev.map((p) => {
            if (p.id === signal.senderId || (signal.senderName && p.name === signal.senderName)) {
              return {
                ...p,
                isMuted: signal.isMuted ?? p.isMuted,
                isCameraOff: signal.isCameraOff ?? p.isCameraOff,
                isHandRaised: signal.isHandRaised ?? p.isHandRaised,
              };
            }
            return p;
          })
        );
        return;
      }

      if (signal.type === "raise-hand") {
        const raised = Boolean(signal.isHandRaised);
        setParticipants((prev) =>
          prev.map((p) => {
            if (p.id === signal.senderId || (signal.senderName && p.name === signal.senderName)) {
              return { ...p, isHandRaised: raised };
            }
            return p;
          })
        );
        if (raised && signal.senderName) {
          setToastMessage(
            isVietnamese ? `${signal.senderName} đang giơ tay` : `${signal.senderName} raised a hand`
          );
        }
        return;
      }

      if (signal.type === "mute-all") {
        setIsMuted(true);
        if (localStreamRef.current) {
          localStreamRef.current.getAudioTracks().forEach((track) => {
            track.enabled = false;
          });
        }
        setParticipants((prev) =>
          prev.map((p) => ({
            ...p,
            isMuted: true,
          }))
        );
        setToastMessage(
          isVietnamese ? "Chủ phòng đã tắt micro của tất cả thành viên" : "Host muted all participants"
        );
        return;
      }

      if (signal.type === "kick") {
        if (!signal.targetId || signal.targetId === myId) {
          if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach((t) => t.stop());
          }
          if (screenStreamRef.current) {
            screenStreamRef.current.getTracks().forEach((t) => t.stop());
          }
          webrtcServiceRef.current?.destroy();
          stompServiceRef.current?.disconnect();
          clearActiveMeeting();
          setRoomIssue("kicked");
        }
        return;
      }

      if (signal.type === "room-ended") {
        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach((t) => t.stop());
        }
        if (screenStreamRef.current) {
          screenStreamRef.current.getTracks().forEach((t) => t.stop());
        }
        webrtcServiceRef.current?.destroy();
        stompServiceRef.current?.disconnect();
        clearActiveMeeting();
        setRoomIssue("ended");
        return;
      }

      if (signal.type === "room-lock") {
        const locked = Boolean(signal.locked);
        setIsRoomLocked(locked);
        setToastMessage(
          locked
            ? isVietnamese
              ? "Chủ phòng đã khóa phòng họp"
              : "Host locked the meeting room"
            : isVietnamese
            ? "Chủ phòng đã mở khóa phòng họp"
            : "Host unlocked the meeting room"
        );
        return;
      }

      if (signal.type === "screen-share" || signal.type === "screen-share-stop") {
        const sharing =
          signal.type === "screen-share-stop" ? false : signal.isScreenSharing !== false;
        const sharerName =
          signal.senderName || (isVietnamese ? "Thành viên" : "Participant");

        setParticipants((prev) =>
          prev.map((p) => {
            if (
              p.id === signal.senderId ||
              (signal.senderName && p.name === signal.senderName && p.id !== "user-current")
            ) {
              return { ...p, isScreenSharing: sharing };
            }
            return p;
          })
        );

        if (sharing) {
          setRemoteScreenSharer({ peerId: signal.senderId, name: sharerName });
          setToastMessage(
            isVietnamese
              ? `${sharerName} đang chia sẻ màn hình`
              : `${sharerName} is sharing their screen`
          );
        } else {
          setRemoteScreenSharer((prev) =>
            prev && (prev.peerId === signal.senderId || prev.name === sharerName) ? null : prev
          );
        }
        return;
      }

      if (signal.type === "user-left") {
        setRemoteScreenSharer((prev) =>
          prev && prev.peerId === signal.senderId ? null : prev
        );
      }

      if (signal.type === "user-joined") {
        stompServiceRef.current?.sendSignal({
          type: "media-state",
          senderId: myId,
          senderName: displayName,
          targetId: signal.senderId,
          isMuted: mediaStateRef.current.isMuted,
          isCameraOff: mediaStateRef.current.isCameraOff,
          isHandRaised: mediaStateRef.current.isHandRaised,
        });
        if (mediaStateRef.current.isScreenSharing) {
          stompServiceRef.current?.sendSignal({
            type: "screen-share",
            senderId: myId,
            senderName: displayName,
            targetId: signal.senderId,
            isScreenSharing: true,
          });
        }
      }

      webrtcServiceRef.current?.handleIncomingSignal(signal);
    };

    const stompService = new MeetingStompService(
      targetRoomKey,
      handleNewStompMessage,
      (connected) => {
        setStompConnected(connected);
        if (connected) {
          setToastMessage(
            isVietnamese
              ? "Đã kết nối STOMP & WebRTC trực tiếp!"
              : "STOMP & WebRTC Live connected!"
          );
          // Broadcast presence to WebRTC peer mesh
          webrtcServiceRef.current?.join();
        }
      },
      handleWebRTCSignal,
      handlePollEvent,
      handleWhiteboardEvent
    );

    stompServiceRef.current = stompService;

    // Initialize WebRTC P2P Mesh Engine BEFORE connecting STOMP/HTTP signaling
    const webrtc = new WebRTCMeetingService(
      targetRoomKey,
      myId,
      displayName,
      localStreamRef.current,
      (sig) => stompService.sendSignal(sig),
      (peerId, stream, peerName) => {
        setRemoteStreams((prev) => {
          const next = { ...prev, [peerId]: stream };
          if (peerName) {
            next[peerName] = stream;
          }
          return next;
        });
        setToastMessage(
          isVietnamese
            ? `Đã kết nối âm thanh & hình ảnh với ${peerName || "thành viên"}`
            : `Connected live audio & video with ${peerName || "peer"}`
        );
      },
      (peerId) => {
        setRemoteStreams((prev) => {
          const next = { ...prev };
          delete next[peerId];
          return next;
        });
        setRemoteScreenSharer((prev) => (prev && prev.peerId === peerId ? null : prev));
      },
      (health) => {
        if (health === "reconnecting" || health === "disconnected") {
          setNetworkStatus("reconnecting");
        } else if (health === "connected") {
          setNetworkStatus((prev) => {
            if (prev === "reconnecting") {
              window.setTimeout(() => setNetworkStatus("ok"), 3200);
              return "reconnected";
            }
            return "ok";
          });
        }
      }
    );
    webrtcServiceRef.current = webrtc;

    // Connect to WebSocket (with automatic HTTP signaling fallback for ngrok/single-port)
    const token = typeof window !== "undefined" ? localStorage.getItem("meetspace_access_token") : null;
    stompService.connect(token || undefined);

    // Initial fetch of chat message history, live polls, and whiteboard state from Backend
    const syncChatHistory = () => {
      chatApi
        .getMessages(targetRoomKey)
        .then((history) => {
          if (history?.content && history.content.length > 0) {
            const mappedHistory: ChatMessage[] = history.content.map((m: ApiChatMessage) => ({
              id: m.id,
              senderId: m.sender?.participantId || "sender",
              senderName: m.sender?.displayName || "Participant",
              senderAvatar: m.sender?.avatarUrl,
              content: m.content,
              timestamp: m.sentAt
                ? new Date(m.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                : "10:00 AM",
              isCurrentUser: m.sender?.displayName === displayName,
              attachment: m.attachment
                ? {
                    id: m.attachment.id,
                    name: m.attachment.name,
                    size: m.attachment.size,
                    type: m.attachment.contentType,
                    url: m.attachment.url,
                    isImage: m.attachment.image,
                  }
                : undefined,
            }));
            setMessages((prev) => {
              const existingIds = new Set(prev.map((item) => item.id));
              const freshMsgs = mappedHistory.filter((item) => !existingIds.has(item.id));
              return freshMsgs.length > 0 ? [...prev, ...freshMsgs] : prev;
            });
          }
        })
        .catch(() => {});
    };

    pollApi
      .listPolls(targetRoomKey)
      .then((list) => {
        if (Array.isArray(list)) setPolls(list);
      })
      .catch(() => {});

    whiteboardApi
      .getElements(targetRoomKey)
      .then((items) => {
        if (Array.isArray(items) && items.length > 0) {
          setWhiteboardElements(items);
        }
      })
      .catch(() => {});

    // Synchronize participants currently joined from MongoDB
    const syncParticipants = () => {
      participantApi
        .getParticipants(targetRoomKey)
        .then((dbParticipants: ApiParticipant[]) => {
          if (dbParticipants && dbParticipants.length > 0) {
            // Check if current user was admitted, removed, or needs rejoin after mobile backgrounding
            if (participantId) {
              const mySelfDb = dbParticipants.find((p) => p.id === participantId);
              if (mySelfDb) {
                if (mySelfDb.status === "JOINED") {
                  setIsInWaitingRoom(false);
                } else if (mySelfDb.status === "REMOVED") {
                  setRoomIssue("kicked");
                } else if (mySelfDb.status === "LEFT") {
                  meetingApi
                    .joinMeeting(roomId, { displayName })
                    .then((res) => {
                      if (res?.participant?.id) {
                        setParticipantId(res.participant.id);
                      }
                    })
                    .catch(() => {});
                }
                setIsHost(mySelfDb.role === "HOST" || mySelfDb.role === "CO_HOST");
              }
            }

            // Waiting participants list for Host
            const waitings: Participant[] = dbParticipants
              .filter((p) => p.status === "WAITING")
              .map((p) => ({
                id: p.id,
                name: p.displayName,
                email: p.email || "",
                role: "Participant",
                isMuted: true,
                isCameraOff: true,
              }));
            setWaitingParticipants(waitings);

            setParticipants((prev) => {
              const mySelfDb = participantId
                ? dbParticipants.find((p) => p.id === participantId)
                : dbParticipants.find((p) => p.displayName === displayName);

              const resolvedSelfRole =
                mySelfDb?.role === "CO_HOST"
                  ? "Co-host"
                  : mySelfDb?.role === "PARTICIPANT"
                  ? "Participant"
                  : "Host";

              const existingSelf = prev.find((p) => p.id === "user-current");
              const self: Participant = existingSelf
                ? { ...existingSelf, role: mySelfDb ? resolvedSelfRole : existingSelf.role }
                : {
                    id: "user-current",
                    name: displayName,
                    email: mySelfDb?.email || "",
                    role: resolvedSelfRole,
                    isMuted: initMic,
                    isCameraOff: initCam,
                  };

              const remotes: Participant[] = dbParticipants
                .filter((p) => {
                  if (p.status !== "JOINED") return false;
                  if (participantId) return p.id !== participantId;
                  return p.displayName !== displayName;
                })
                .map((p) => {
                  const existing = prev.find((prevP) => prevP.id === p.id);
                  return {
                    id: p.id,
                    name: p.displayName,
                    email: p.email || "",
                    role: (p.role === "HOST" ? "Host" : p.role === "CO_HOST" ? "Co-host" : "Participant"),
                    isMuted: existing ? existing.isMuted : false,
                    isCameraOff: existing ? existing.isCameraOff : false,
                    isSpeaking: existing?.isSpeaking ?? false,
                    isHandRaised: existing?.isHandRaised ?? false,
                    isScreenSharing: existing?.isScreenSharing ?? false,
                  };
                });

              return [self, ...remotes];
            });
          }
        })
        .catch(() => {});
    };

    syncChatHistory();
    syncParticipants();

    let heartbeatTick = 0;
    // 3-second heartbeat sync for multi-user presence, chat fallback & room-ended check
    const syncTimer = setInterval(() => {
      syncChatHistory();
      syncParticipants();
      heartbeatTick += 1;
      if (heartbeatTick % 2 === 0) {
        meetingApi
          .getMeetingByCode(roomId)
          .then((m) => {
            if (m && (m.status === "ENDED" || m.status === "CANCELLED")) {
              if (localStreamRef.current) {
                localStreamRef.current.getTracks().forEach((t) => t.stop());
              }
              if (screenStreamRef.current) {
                screenStreamRef.current.getTracks().forEach((t) => t.stop());
              }
              webrtc.destroy();
              stompService.disconnect();
              clearActiveMeeting();
              setRoomIssue("ended");
            }
          })
          .catch(() => {});
      }
    }, 3000);

    return () => {
      clearInterval(syncTimer);
      webrtc.destroy();
      stompService.disconnect();
    };
  }, [roomId, meetingMongoId, displayName, participantId, joinSettled, mediaSettled, roomIssue, isVietnamese, isConflictingActiveRoom, clearActiveMeeting, initCam, initMic]);

  // Keep WebRTC active peer connection tracks in sync when localStream changes
  React.useEffect(() => {
    if (webrtcServiceRef.current && localStream) {
      webrtcServiceRef.current.updateLocalStream(localStream);
    }
  }, [localStream]);

  // Timer
  React.useEffect(() => {
    const timer = setInterval(() => {
      setDurationSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Dismiss welcome toast
  React.useEffect(() => {
    const t = setTimeout(() => setToastMessage(null), 5000);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Toggle Microphone (acquires mic track on demand if initial capture failed)
  const handleToggleMic = async () => {
    const myId = participantId || clientPeerIdRef.current;
    const nextMuted = !isMuted;

    if (!nextMuted && !(localStreamRef.current?.getAudioTracks().length)) {
      if (typeof window !== "undefined" && navigator.mediaDevices?.getUserMedia) {
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          const existingTracks = localStreamRef.current?.getTracks() || [];
          const merged = new MediaStream([...existingTracks, ...audioOnly.getAudioTracks()]);
          localStreamRef.current = merged;
          setLocalStream(merged);
          setMediaError(null);
          webrtcServiceRef.current?.updateLocalStream(merged);
        } catch {
          setToastMessage(
            isVietnamese
              ? "Không thể bật Micro. Vui lòng kiểm tra quyền micro trên trình duyệt."
              : "Could not access microphone. Please check browser permissions."
          );
          return;
        }
      }
    }

    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !nextMuted;
      });
    }

    setIsMuted(nextMuted);
    setParticipants((prev) =>
      prev.map((p) => (p.id === "user-current" ? { ...p, isMuted: nextMuted } : p))
    );
    stompServiceRef.current?.sendSignal({
      type: "media-state",
      senderId: myId,
      senderName: displayName,
      isMuted: nextMuted,
      isCameraOff: mediaStateRef.current.isCameraOff,
      isHandRaised: mediaStateRef.current.isHandRaised,
    });
  };

  // Toggle Camera (acquires camera track on demand if joined audio-only)
  const handleToggleCamera = async () => {
    const myId = participantId || clientPeerIdRef.current;
    const nextOff = !isCameraOff;

    if (!nextOff && !(localStreamRef.current?.getVideoTracks().length)) {
      if (typeof window !== "undefined" && navigator.mediaDevices?.getUserMedia) {
        try {
          const videoOnly = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
            audio: false,
          });
          const existingTracks = localStreamRef.current?.getTracks() || [];
          const merged = new MediaStream([...existingTracks, ...videoOnly.getVideoTracks()]);
          localStreamRef.current = merged;
          setLocalStream(merged);
          webrtcServiceRef.current?.updateLocalStream(merged);
        } catch {
          setToastMessage(
            isVietnamese
              ? "Không thể bật Camera (không tìm thấy hoặc bị chặn quyền)."
              : "Could not access camera (missing or permission denied)."
          );
          return;
        }
      }
    }

    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((track) => {
        track.enabled = !nextOff;
      });
    }

    setIsCameraOff(nextOff);
    setParticipants((prev) =>
      prev.map((p) => (p.id === "user-current" ? { ...p, isCameraOff: nextOff } : p))
    );
    stompServiceRef.current?.sendSignal({
      type: "media-state",
      senderId: myId,
      senderName: displayName,
      isMuted: mediaStateRef.current.isMuted,
      isCameraOff: nextOff,
      isHandRaised: mediaStateRef.current.isHandRaised,
    });
  };

  // Real Screen Sharing using getDisplayMedia + WebRTC track replacement & peer signaling
  const stopLocalScreenShare = React.useCallback(
    async (streamToStop?: MediaStream | null) => {
      const myId = participantId || clientPeerIdRef.current;
      const targetStream = streamToStop ?? screenStream;
      if (targetStream) {
        targetStream.getTracks().forEach((t) => {
          t.onended = null;
          t.stop();
        });
      }
      setScreenStream(null);
      setIsScreenSharing(false);
      setParticipants((prev) =>
        prev.map((p) => (p.id === "user-current" ? { ...p, isScreenSharing: false } : p))
      );
      await webrtcServiceRef.current?.setScreenTrack(null);
      stompServiceRef.current?.sendSignal({
        type: "screen-share-stop",
        senderId: myId,
        senderName: displayName,
        isScreenSharing: false,
      });
    },
    [displayName, participantId, screenStream]
  );

  const handleToggleScreenShare = async () => {
    const myId = participantId || clientPeerIdRef.current;

    if (!isScreenSharing) {
      if (typeof window === "undefined" || !navigator.mediaDevices?.getDisplayMedia) {
        setToastMessage(
          isVietnamese
            ? "Trình duyệt trên thiết bị này chưa hỗ trợ chia sẻ màn hình."
            : "Screen sharing is not supported on this browser/device."
        );
        return;
      }

      try {
        const displayStream = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: { ideal: 30, max: 30 } },
          audio: true,
        });

        const screenTrack = displayStream.getVideoTracks()[0] || null;
        if (!screenTrack) {
          displayStream.getTracks().forEach((t) => t.stop());
          return;
        }

        let stopped = false;
        screenTrack.onended = () => {
          if (stopped) return;
          stopped = true;
          void stopLocalScreenShare(displayStream);
        };

        setScreenStream(displayStream);
        setIsScreenSharing(true);
        setRemoteScreenSharer(null);
        setParticipants((prev) =>
          prev.map((p) => (p.id === "user-current" ? { ...p, isScreenSharing: true } : p))
        );

        await webrtcServiceRef.current?.setScreenTrack(screenTrack);
        stompServiceRef.current?.sendSignal({
          type: "screen-share",
          senderId: myId,
          senderName: displayName,
          isScreenSharing: true,
        });
        setToastMessage(
          isVietnamese
            ? "Đang chia sẻ màn hình cho mọi người trong phòng"
            : "Sharing your screen with everyone in the room"
        );
      } catch (err) {
        console.warn("Screen share cancelled or not allowed:", err);
      }
    } else {
      await stopLocalScreenShare(screenStream);
    }
  };

  const handleToggleHand = () => {
    const myId = participantId || clientPeerIdRef.current;
    setIsHandRaised((v) => {
      const next = !v;
      setParticipants((prev) =>
        prev.map((p) => (p.id === "user-current" ? { ...p, isHandRaised: next } : p))
      );
      stompServiceRef.current?.sendSignal({
        type: "raise-hand",
        senderId: myId,
        senderName: displayName,
        isHandRaised: next,
      });
      return next;
    });
  };

  const handleTogglePanel = (panel: "participants" | "chat" | "polls" | "info") => {
    setActivePanel((curr) => {
      const next = curr === panel ? null : panel;
      if (next === "chat") {
        setUnreadChatCount(0);
      }
      return next;
    });
  };

  const handlePin = (id: string) => {
    setPinnedId((curr) => (curr === id ? null : id));
  };

  // Send message via real WebSocket STOMP (with REST fallback)
  const handleSendMessage = async (content: string) => {
    const targetRoomKey = meetingMongoId || roomId;

    const optimisticMsg: ChatMessage = {
      id: `opt-${Date.now()}`,
      senderId: participantId || "user-current",
      senderName: displayName,
      content,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      isCurrentUser: true,
    };

    setMessages((prev) => [...prev, optimisticMsg]);

    let sentViaStomp = false;
    if (stompServiceRef.current && stompConnected) {
      sentViaStomp = stompServiceRef.current.sendMessage({
        content,
        participantId: participantId || "host-participant",
        messageType: "TEXT",
      });
    }

    if (!sentViaStomp) {
      try {
        await chatApi.sendMessage(
          targetRoomKey,
          participantId || "host-participant",
          content
        );
      } catch (err) {
        console.warn("REST chat fallback error:", err);
      }
    }
  };

  // Upload and broadcast real file attachment in room chat
  const handleUploadChatFile = async (file: File) => {
    const targetRoomKey = meetingMongoId || roomId;
    const saved = await chatApi.uploadAttachment(targetRoomKey, file, {
      participantId: participantId || undefined,
      senderName: displayName,
    });
    const mapped: ChatMessage = {
      id: saved.id,
      senderId: saved.sender?.participantId || participantId || "user-current",
      senderName: saved.sender?.displayName || displayName,
      senderAvatar: saved.sender?.avatarUrl,
      content: saved.content,
      timestamp: saved.sentAt
        ? new Date(saved.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      isCurrentUser: true,
      attachment: saved.attachment
        ? {
            id: saved.attachment.id,
            name: saved.attachment.name,
            size: saved.attachment.size,
            type: saved.attachment.contentType,
            url: saved.attachment.url,
            isImage: saved.attachment.image,
          }
        : undefined,
    };
    setMessages((prev) => (prev.some((m) => m.id === mapped.id) ? prev : [...prev, mapped]));
    setToastMessage(
      isVietnamese ? `Đã gửi tệp "${file.name}" vào khung chat` : `Shared "${file.name}" in chat`
    );
  };

  // Live Polls handlers
  const handleCreatePoll = async (payload: {
    question: string;
    options: string[];
    allowMultiple: boolean;
  }) => {
    const targetRoomKey = meetingMongoId || roomId;
    const myId = participantId || clientPeerIdRef.current || "host";
    const created = await pollApi.createPoll(targetRoomKey, {
      ...payload,
      createdById: myId,
      createdByName: displayName,
    });
    setPolls((prev) => (prev.some((p) => p.id === created.id) ? prev : [created, ...prev]));
  };

  const handleVotePoll = async (pollId: string, optionId: string) => {
    const targetRoomKey = meetingMongoId || roomId;
    const myId = participantId || clientPeerIdRef.current || displayName;
    const updated = await pollApi.vote(targetRoomKey, pollId, myId, [optionId]);
    setPolls((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleClosePoll = async (pollId: string) => {
    const targetRoomKey = meetingMongoId || roomId;
    const closed = await pollApi.closePoll(targetRoomKey, pollId);
    setPolls((prev) => prev.map((p) => (p.id === closed.id ? closed : p)));
  };

  // Collaborative Whiteboard handlers
  const handleAddWhiteboardElement = (element: WhiteboardElement) => {
    const myId = participantId || clientPeerIdRef.current || "user-current";
    setWhiteboardElements((prev) => [...prev, element]);
    stompServiceRef.current?.sendWhiteboardEvent({
      type: "ADD",
      element,
      senderId: myId,
      senderName: displayName,
      timestamp: Date.now(),
    });
  };

  const handleUndoWhiteboard = () => {
    const myId = participantId || clientPeerIdRef.current || "user-current";
    let targetIndex = -1;
    for (let i = whiteboardElements.length - 1; i >= 0; i--) {
      if (whiteboardElements[i].authorId === myId) {
        targetIndex = i;
        break;
      }
    }
    if (targetIndex === -1 && whiteboardElements.length > 0) {
      targetIndex = whiteboardElements.length - 1;
    }
    if (targetIndex === -1) return;

    const targetId = whiteboardElements[targetIndex].id;
    setWhiteboardElements((prev) => prev.filter((el) => el.id !== targetId));
    stompServiceRef.current?.sendWhiteboardEvent({
      type: "UNDO",
      elementId: targetId,
      senderId: myId,
      senderName: displayName,
      timestamp: Date.now(),
    });
  };

  const handleClearWhiteboard = () => {
    const myId = participantId || clientPeerIdRef.current || "user-current";
    setWhiteboardElements([]);
    stompServiceRef.current?.sendWhiteboardEvent({
      type: "CLEAR",
      senderId: myId,
      senderName: displayName,
      timestamp: Date.now(),
    });
  };

  const handleTriggerReaction = (label: string) => {
    setToastMessage(`${displayName}: ${label}`);
    window.setTimeout(() => setToastMessage(null), 2200);
  };

  const handleMuteAll = () => {
    const myId = participantId || clientPeerIdRef.current;
    setParticipants((prev) =>
      prev.map((p) => (p.id !== "user-current" ? { ...p, isMuted: true } : p))
    );
    stompServiceRef.current?.sendSignal({
      type: "mute-all",
      senderId: myId,
      senderName: displayName,
    });
    setToastMessage(t.allMutedToast);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleKickParticipant = async (targetId: string, targetName: string) => {
    const targetRoomKey = meetingMongoId || roomId;
    const myId = participantId || clientPeerIdRef.current;
    try {
      await participantApi.removeParticipant(targetRoomKey, targetId);
      stompServiceRef.current?.sendSignal({
        type: "kick",
        senderId: myId,
        senderName: displayName,
        targetId,
      });
      setParticipants((prev) => prev.filter((p) => p.id !== targetId));
      setToastMessage(
        isVietnamese ? `Đã mời ${targetName} rời phòng họp` : `Removed ${targetName} from the meeting`
      );
    } catch (err) {
      console.warn("Failed to remove participant:", err);
      setToastMessage(
        isVietnamese ? "Không thể mời thành viên rời phòng" : "Failed to remove participant"
      );
    }
  };

  const handleToggleRoomLock = async () => {
    const targetRoomKey = meetingMongoId || roomId;
    const nextLocked = !isRoomLocked;
    const myId = participantId || clientPeerIdRef.current;
    try {
      await meetingApi.setRoomLock(targetRoomKey, nextLocked);
      setIsRoomLocked(nextLocked);
      stompServiceRef.current?.sendSignal({
        type: "room-lock",
        senderId: myId,
        senderName: displayName,
        locked: nextLocked,
      });
      setToastMessage(
        nextLocked
          ? isVietnamese
            ? "Đã khóa phòng họp"
            : "Meeting room locked"
          : isVietnamese
          ? "Đã mở khóa phòng họp"
          : "Meeting room unlocked"
      );
    } catch (err) {
      console.warn("Failed to toggle room lock:", err);
    }
  };

  // Back arrow (<): step out temporarily to dashboard while staying in this active meeting (locks creating/joining other rooms)
  const handleMinimizeMeeting = () => {
    enterMeeting({
      roomId,
      meetingMongoId: meetingMongoId || undefined,
      title: meetingTitle,
      displayName,
      isHost,
      participantId: participantId || undefined,
    });
    minimizeMeeting();
    router.push("/meetings");
  };

  // Red button: "all" ends the meeting for everyone; "self" leaves only current user (auto-closes if room becomes empty)
  const handleLeaveMeeting = async (mode: "self" | "all" = "self") => {
    const targetRoomKey = meetingMongoId || roomId;
    const myId = participantId || clientPeerIdRef.current;

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    if (recTimerRef.current) {
      clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }

    if (screenStreamRef.current) {
      stompServiceRef.current?.sendSignal({
        type: "screen-share-stop",
        senderId: myId,
        senderName: displayName,
        isScreenSharing: false,
      });
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
    }

    const shouldEndRoom = mode === "all" || (isHost && participants.length <= 1);
    if (shouldEndRoom) {
      stompServiceRef.current?.sendSignal({
        type: "room-ended",
        senderId: myId,
        senderName: displayName,
      });
      await meetingApi.endMeeting(targetRoomKey).catch(async () => {
        if (participantId) {
          await participantApi.leaveMeeting(targetRoomKey, participantId).catch(() => {});
        }
      });
    } else if (participantId) {
      // Backend ParticipantService.leaveMeeting also auto-closes the room if remainingActive == 0
      await participantApi.leaveMeeting(targetRoomKey, participantId).catch(() => {});
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    webrtcServiceRef.current?.destroy();
    stompServiceRef.current?.disconnect();
    clearActiveMeeting();
    router.push("/meetings");
  };

  const releaseRecordingCapture = () => {
    recordingSourceStreamRef.current?.getTracks().forEach((track) => track.stop());
    recordingSourceStreamRef.current = null;
    recordingCaptureStreamRef.current?.getTracks().forEach((track) => track.stop());
    recordingCaptureStreamRef.current = null;

    const audioContext = recordingAudioContextRef.current;
    recordingAudioContextRef.current = null;
    if (audioContext && audioContext.state !== "closed") {
      void audioContext.close().catch(() => {});
    }
  };

  // Records the meeting tab/window chosen by the host, never the webcam stream.
  const handleToggleRecording = async () => {
    if (!isRecording) {
      if (!isHost) {
        setToastMessage(
          isVietnamese
            ? "Chỉ chủ phòng mới có thể ghi hình cuộc họp."
            : "Only the meeting host can record the meeting."
        );
        return;
      }

      let displayStream: MediaStream | null = null;
      try {
        if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === "undefined") {
          throw new Error("Screen capture is not supported");
        }

        type DisplayMediaOptionsWithTabHint = DisplayMediaStreamOptions & {
          preferCurrentTab?: boolean;
          selfBrowserSurface?: "include" | "exclude";
          systemAudio?: "include" | "exclude";
          surfaceSwitching?: "include" | "exclude";
        };

        // The browser chooser is intentional: the host must choose the meeting tab/window.
        // Chromium uses these hints to highlight the current tab and its audio checkbox.
        displayStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true,
          preferCurrentTab: true,
          selfBrowserSurface: "include",
          systemAudio: "include",
          surfaceSwitching: "include",
        } as DisplayMediaOptionsWithTabHint);
        recordingSourceStreamRef.current = displayStream;

        if (displayStream.getVideoTracks().length === 0) {
          throw new Error("No meeting video track was selected");
        }

        const recordingTracks: MediaStreamTrack[] = [...displayStream.getVideoTracks()];
        const audioSources = [displayStream, localStreamRef.current].filter(
          (stream): stream is MediaStream => Boolean(stream?.getAudioTracks().length)
        );

        if (audioSources.length > 0) {
          const audioContext = new AudioContext();
          const destination = audioContext.createMediaStreamDestination();
          audioSources.forEach((stream) => {
            audioContext.createMediaStreamSource(new MediaStream(stream.getAudioTracks())).connect(destination);
          });
          recordingAudioContextRef.current = audioContext;
          recordingTracks.push(...destination.stream.getAudioTracks());
        }

        const streamToRecord = new MediaStream(recordingTracks);
        recordingCaptureStreamRef.current = streamToRecord;
        const mimeType = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(
          (candidate) => MediaRecorder.isTypeSupported(candidate)
        );
        const recorder = mimeType
          ? new MediaRecorder(streamToRecord, { mimeType })
          : new MediaRecorder(streamToRecord);
        recordedChunksRef.current = [];

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            recordedChunksRef.current.push(e.data);
          }
        };

        recorder.onstop = async () => {
          if (recTimerRef.current) {
            clearInterval(recTimerRef.current);
            recTimerRef.current = null;
          }
          setIsRecording(false);
          releaseRecordingCapture();

          const baseMimeType = (recorder.mimeType || mimeType || "video/webm").split(";")[0] || "video/webm";
          const ext = baseMimeType.includes("mp4") ? "mp4" : "webm";
          const blob = new Blob(recordedChunksRef.current, { type: baseMimeType });
          const elapsedSecs = recStartedAtRef.current
            ? Math.max(1, Math.round((Date.now() - recStartedAtRef.current) / 1000))
            : 0;
          const durationFormatted = `${Math.floor(elapsedSecs / 60)
            .toString()
            .padStart(2, "0")}:${(elapsedSecs % 60).toString().padStart(2, "0")}`;

          // Save recording directly to Backend Recordings Library (no forced local auto-download)
          try {
            const formData = new FormData();
            formData.append("file", blob, `meetspace-${roomId}.${ext}`);
            formData.append("meetingId", roomId);
            formData.append("title", meetingTitle);
            formData.append("hostName", displayName);
            formData.append("duration", durationFormatted);

            await recordingsApi.uploadRecording(formData);
            setToastMessage(
              isVietnamese
                ? "Đã lưu bản ghi vào trang Bản ghi! Bạn có thể xem lại hoặc tải về tại mục Bản ghi."
                : "Recording saved to your Recordings library! You can watch or download it anytime."
            );
          } catch (uploadErr) {
            console.warn("Upload recording error:", uploadErr);
            setToastMessage(
              isVietnamese
                ? "Không thể lưu bản ghi vào thư viện. Video không được tự tải về máy; hãy kiểm tra MinIO rồi ghi lại."
                : "Could not save the recording to the library. The video was not downloaded automatically; check MinIO and record again."
            );
          } finally {
            mediaRecorderRef.current = null;
          }
        };

        displayStream.getVideoTracks()[0]?.addEventListener("ended", () => {
          if (mediaRecorderRef.current === recorder && recorder.state !== "inactive") {
            recorder.stop();
          }
        });

        recStartedAtRef.current = Date.now();
        recorder.start(1000);
        mediaRecorderRef.current = recorder;
        setIsRecording(true);
        setRecDuration(0);

        recTimerRef.current = setInterval(() => {
          setRecDuration((s) => s + 1);
        }, 1000);

        setToastMessage(
          isVietnamese
            ? "Đang ghi tab/cuộc họp. Hãy chọn đúng tab cuộc họp và bật Chia sẻ âm thanh tab trong hộp thoại trình duyệt."
            : "Recording the meeting tab. Select the meeting tab and enable Share tab audio in the browser dialog."
        );
      } catch (err) {
        console.error("Failed to start MediaRecorder:", err);
        displayStream?.getTracks().forEach((track) => track.stop());
        releaseRecordingCapture();
        setToastMessage(
          isVietnamese
            ? "Không thể bắt đầu ghi hình. Hãy cho phép trình duyệt chia sẻ tab/cuộc họp."
            : "Could not start recording. Allow the browser to share the meeting tab/window."
        );
      }
    } else {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      if (recTimerRef.current) {
        clearInterval(recTimerRef.current);
        recTimerRef.current = null;
      }
    }
  };

  const handleAdmitParticipant = async (targetId: string) => {
    try {
      const targetRoomKey = meetingMongoId || roomId;
      await participantApi.admitParticipant(targetRoomKey, targetId);
      setWaitingParticipants((prev) => prev.filter((p) => p.id !== targetId));
      setToastMessage(isVietnamese ? "Đã duyệt thành viên vào cuộc họp!" : "Admitted participant to meeting!");
    } catch (err) {
      console.warn("Failed to admit participant:", err);
    }
  };

  const handleRejectParticipant = async (targetId: string) => {
    try {
      const targetRoomKey = meetingMongoId || roomId;
      await participantApi.removeParticipant(targetRoomKey, targetId);
      setWaitingParticipants((prev) => prev.filter((p) => p.id !== targetId));
      setToastMessage(isVietnamese ? "Đã từ chối thành viên vào phòng!" : "Declined participant from meeting!");
    } catch (err) {
      console.warn("Failed to reject participant:", err);
    }
  };

  // Conflict Guard: user stepped out via Back arrow (<) from another active meeting -> block entering a second room
  if (isConflictingActiveRoom && activeMeeting) {
    return (
      <div className="min-h-screen w-full studio-canvas text-ink flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-paper border border-line rounded-2xl p-8 space-y-5 shadow-lg">
          <span className="inline-flex items-center gap-2 font-mono text-xs px-2.5 py-1 rounded-md bg-coral-soft text-[#A34B42] dark:text-[#E59990] border border-coral/30">
            <span className="w-2 h-2 rounded-full bg-coral animate-pulse" />
            {isVietnamese ? "Đang trong cuộc họp khác" : "Already in another meeting"}
          </span>
          <h1 className="text-xl font-bold text-ink leading-snug">
            {isVietnamese
              ? `Bạn đang ở trong phòng "${activeMeeting.title}"`
              : `You are currently in "${activeMeeting.title}"`}
          </h1>
          <p className="text-sm text-ink-soft leading-relaxed">
            {isVietnamese
              ? `Không thể tham gia phòng ${roomId} khi bạn chưa kết thúc hoặc rời khỏi cuộc họp ${activeMeeting.roomId}.`
              : `You cannot join ${roomId} until you return to or end your current meeting (${activeMeeting.roomId}).`}
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-2">
            <Button
              variant="accent"
              onClick={() =>
                router.push(
                  `/meeting/${encodeURIComponent(activeMeeting.roomId)}?title=${encodeURIComponent(
                    activeMeeting.title
                  )}`
                )
              }
              className="flex-1 text-xs"
            >
              {isVietnamese ? "Quay lại phòng đang họp" : "Return to active room"}
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                await endOrLeaveActiveMeeting();
              }}
              className="flex-1 text-xs"
            >
              {activeMeeting.isHost
                ? isVietnamese
                  ? "Đóng phòng cũ"
                  : "End previous room"
                : isVietnamese
                ? "Rời phòng cũ"
                : "Leave previous room"}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Scheduled meeting hasn't reached its start time yet -> countdown & auto-enter
  if (roomIssue === "not_started") {
    const startMs = scheduledStartAtIso ? new Date(scheduledStartAtIso).getTime() : 0;
    const remSec = startMs ? Math.max(0, Math.ceil((startMs - countdownNowMs) / 1000)) : 0;
    const hrs = Math.floor(remSec / 3600);
    const mins = Math.floor((remSec % 3600) / 60);
    const secs = remSec % 60;
    const countdownLabel = `${String(hrs).padStart(2, "0")}:${String(mins).padStart(
      2,
      "0"
    )}:${String(secs).padStart(2, "0")}`;
    const startFormatted = scheduledStartAtIso
      ? new Date(scheduledStartAtIso).toLocaleString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })
      : "";

    return (
      <div className="min-h-screen w-full studio-canvas text-ink flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-paper border border-line rounded-2xl p-8 space-y-5 text-center shadow-lg">
          <span className="inline-block font-mono text-xs px-2.5 py-1 rounded-md bg-accent-soft text-accent border border-accent/25">
            {roomId}
          </span>
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold text-ink leading-snug">{meetingTitle}</h1>
            <p className="text-sm font-medium text-accent">
              {isVietnamese ? "Phòng họp chưa tới giờ mở" : "This meeting hasn't started yet"}
            </p>
          </div>

          {startMs > 0 && (
            <div className="py-4 px-5 rounded-2xl bg-paper-deep/70 border border-line space-y-1">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-ink-soft block">
                {isVietnamese ? "Tự động mở phòng sau" : "Opens automatically in"}
              </span>
              <div className="font-mono text-3xl font-bold text-ink tabular-nums">
                {countdownLabel}
              </div>
              <p className="text-xs text-ink-soft font-mono">{startFormatted}</p>
            </div>
          )}

          <p className="text-xs text-ink-soft leading-relaxed">
            {isVietnamese
              ? "Hệ thống sẽ tự động mở phòng đúng giờ hẹn và tự động đóng khi hết thời gian cuộc họp."
              : "The room will open automatically at the scheduled time and close when the slot ends."}
          </p>

          <div className="flex items-center gap-3 pt-1">
            <Button
              variant="accent"
              onClick={() => router.push("/meetings")}
              className="flex-1 text-xs"
            >
              {isVietnamese ? "Về danh sách họp" : "Back to meetings"}
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push("/schedule")}
              className="flex-1 text-xs"
            >
              {isVietnamese ? "Xem lịch họp" : "View schedule"}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Boundary states: Not Found / Ended / Room Full / Rejected by Host
  if (roomIssue !== "none") {
    const issueMap = {
      not_found: {
        title: isVietnamese ? "Phòng này không tồn tại hoặc liên kết đã sai." : "Room not found or invalid link.",
        desc: isVietnamese
          ? "Kiểm tra lại mã phòng họp hoặc nhờ chủ phòng gửi lại đường dẫn mới."
          : "Double-check the room code or ask the host for an updated link.",
      },
      ended: {
        title: isVietnamese ? "Cuộc họp này đã kết thúc." : "This meeting has ended.",
        desc: isVietnamese
          ? "Phòng họp đã đóng. Bạn có thể tạo phòng mới hoặc xem lại lịch sử cuộc họp."
          : "The session is closed. You can open a new room or view past meetings.",
      },
      full: {
        title: isVietnamese ? "Phòng họp hiện đã đủ số người tối đa." : "Room is currently full.",
        desc: isVietnamese
          ? "Vui lòng thử lại sau ít phút hoặc liên hệ chủ phòng."
          : "Please try again shortly or contact the meeting host.",
      },
      rejected: {
        title: isVietnamese ? "Chủ phòng chưa duyệt yêu cầu vào phòng." : "Entry request declined.",
        desc: isVietnamese
          ? "Yêu cầu tham gia phòng của bạn đã bị từ chối hoặc phòng chờ đã đóng."
          : "Your request to join from the waiting room was declined.",
      },
      locked: {
        title: isVietnamese ? "Phòng họp này đang bị khóa." : "This meeting room is locked.",
        desc: isVietnamese
          ? "Chủ phòng đã tạm khóa phòng và không nhận thêm người mới lúc này."
          : "The host has locked this room and it is not accepting new entrants right now.",
      },
      kicked: {
        title: isVietnamese ? "Bạn đã được mời rời khỏi phòng họp." : "You were removed from the meeting.",
        desc: isVietnamese
          ? "Chủ phòng hoặc điều phối viên đã kết thúc phiên tham gia của bạn."
          : "The host or a moderator ended your session in this room.",
      },
    };
    const info = issueMap[roomIssue];
    return (
      <div className="min-h-screen w-full studio-canvas text-ink flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-paper border border-line rounded-2xl p-8 space-y-5 shadow-lg">
          <span className="inline-block font-mono text-xs px-2.5 py-1 rounded-md bg-coral-soft text-[#A34B42] dark:text-[#E59990] border border-coral/30">
            {roomId}
          </span>
          <h1 className="text-xl font-bold text-ink leading-snug">
            {info.title}
          </h1>
          <p className="text-sm text-ink-soft leading-relaxed">{info.desc}</p>
          <div className="flex items-center gap-3 pt-2">
            <Button variant="accent" onClick={() => router.push("/meetings")} className="flex-1 text-xs">
              {isVietnamese ? "Về danh sách họp" : "Back to meetings"}
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push("/join")}
              className="flex-1 text-xs"
            >
              {isVietnamese ? "Nhập mã khác" : "Enter another code"}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Waiting Room View for Attendees waiting for Host approval
  if (isInWaitingRoom) {
    return (
      <div className="min-h-screen w-full studio-canvas text-ink flex flex-col items-center justify-center p-6 relative overflow-hidden">
        <div className="max-w-md w-full bg-paper border border-line rounded-2xl p-8 flex flex-col items-center text-center space-y-6 relative z-10 shadow-lg">
          <div className="w-12 h-12 rounded-full bg-accent-soft border border-accent/25 flex items-center justify-center">
            <span className="w-3 h-3 rounded-full bg-accent animate-pulse" />
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-bold text-ink tracking-tight">{meetingTitle}</h2>
            <p className="font-mono text-xs text-ink-soft">{roomId}</p>
          </div>

          <div className="p-4 rounded-xl bg-paper-deep/60 border border-line w-full space-y-1.5 text-left">
            <p className="text-xs font-semibold text-ink">
              {isVietnamese ? "Vui lòng đợi trong phòng chờ" : "Please wait in the waiting room"}
            </p>
            <p className="text-xs text-ink-soft leading-relaxed">
              {isVietnamese
                ? "Chủ phòng đã bật chế độ phòng chờ. Bạn sẽ được tự động đưa vào cuộc họp ngay khi được duyệt..."
                : "The host has enabled the waiting room. You will automatically join as soon as you are admitted..."}
            </p>
          </div>

          {/* User Self Camera Preview while waiting */}
          <div className="w-56 h-36 rounded-xl bg-paper-deep overflow-hidden relative border border-line flex items-center justify-center">
            {localStream && !isCameraOff ? (
              <video
                ref={(el) => {
                  if (el && localStream) el.srcObject = localStream;
                }}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover -scale-x-100"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-ink-soft">
                {isVietnamese ? "Camera đã tắt" : "Camera off"}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 w-full">
            <Button
              onClick={handleToggleMic}
              variant="outline"
              className="flex-1 text-xs h-10"
            >
              {isMuted ? (isVietnamese ? "Bật Mic" : "Unmute") : (isVietnamese ? "Tắt Mic" : "Mute")}
            </Button>
            <Button
              onClick={handleToggleCamera}
              variant="outline"
              className="flex-1 text-xs h-10"
            >
              {isCameraOff ? (isVietnamese ? "Bật Cam" : "Start Cam") : (isVietnamese ? "Tắt Cam" : "Stop Cam")}
            </Button>
          </div>

          <Button
            onClick={() => router.push("/meetings")}
            variant="destructive"
            className="w-full text-xs font-medium h-10"
          >
            {isVietnamese ? "Rời khỏi phòng chờ" : "Leave waiting room"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-full studio-canvas text-ink overflow-hidden select-none relative">
      {/* Top Header */}
      <MeetingHeader
        meetingTitle={meetingTitle}
        roomId={roomId}
        participantCount={participants.length}
        durationSeconds={durationSeconds}
        layoutMode={layoutMode}
        onToggleLayout={() =>
          setLayoutMode((m) => (m === "gallery" ? "speaker" : "gallery"))
        }
        onToggleInfo={() => handleTogglePanel("info")}
        infoOpen={activePanel === "info"}
        stompConnected={stompConnected}
        canModerate={isHost}
        isRoomLocked={isRoomLocked}
        onToggleLock={handleToggleRoomLock}
        onMinimize={handleMinimizeMeeting}
      />

      {/* Main Conference Content & Right Collapsible Panels */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Main Video Area (kept mounted with sr-only while whiteboard is open so WebRTC audio never stops!) */}
        <div className={isWhiteboardOpen ? "sr-only" : "flex-1 flex min-w-0 min-h-0"}>
          <VideoGrid
            participants={participants}
            layoutMode={layoutMode}
            pinnedId={pinnedId}
            onPin={handlePin}
            isScreenSharing={isScreenSharing}
            screenSharerName={displayName}
            localStream={localStream}
            screenStream={screenStream}
            remoteScreenSharer={remoteScreenSharer}
            remoteStreams={remoteStreams}
          />
        </div>

        {/* Collaborative Whiteboard Workspace */}
        {isWhiteboardOpen && (
          <MeetingWhiteboard
            roomId={roomId}
            meetingTitle={meetingTitle}
            elements={whiteboardElements}
            currentUserId={participantId || clientPeerId || "user-current"}
            currentUserName={displayName}
            lastAuthorNotice={whiteboardNotice}
            onAddElement={handleAddWhiteboardElement}
            onUndo={handleUndoWhiteboard}
            onClear={handleClearWhiteboard}
            onClose={() => setIsWhiteboardOpen(false)}
          />
        )}

        {/* Right Collapsible Panel */}
        {activePanel === "participants" && (
          <ParticipantsPanel
            participants={participants}
            onClose={() => setActivePanel(null)}
            onMuteAll={handleMuteAll}
            onInvite={() => handleTogglePanel("info")}
            waitingParticipants={waitingParticipants}
            onAdmit={handleAdmitParticipant}
            onReject={handleRejectParticipant}
            canModerate={isHost}
            onKick={handleKickParticipant}
          />
        )}

        {activePanel === "chat" && (
          <MeetingChatPanel
            messages={messages}
            onSendMessage={handleSendMessage}
            onUploadFile={handleUploadChatFile}
            onClose={() => setActivePanel(null)}
            stompConnected={stompConnected}
          />
        )}

        {activePanel === "polls" && (
          <MeetingPollsPanel
            polls={polls}
            currentVoterId={participantId || clientPeerId || displayName}
            canModerate={isHost}
            onCreatePoll={handleCreatePoll}
            onVote={handleVotePoll}
            onClosePoll={handleClosePoll}
            onClose={() => setActivePanel(null)}
          />
        )}

        {activePanel === "info" && (
          <MeetingInfoPanel
            meetingTitle={meetingTitle}
            roomId={roomId}
            isRoomLocked={isRoomLocked}
            transportProvider={transportProvider}
            onClose={() => setActivePanel(null)}
          />
        )}
      </div>

      {/* Bottom Floating Control Dock */}
      <MeetingControls
        isMuted={isMuted}
        onToggleMic={handleToggleMic}
        isCameraOff={isCameraOff}
        onToggleCamera={handleToggleCamera}
        isScreenSharing={isScreenSharing}
        onToggleScreenShare={handleToggleScreenShare}
        isWhiteboardOpen={isWhiteboardOpen}
        onToggleWhiteboard={() => setIsWhiteboardOpen((open) => !open)}
        isHandRaised={isHandRaised}
        onToggleHand={handleToggleHand}
        activePanel={activePanel}
        onTogglePanel={handleTogglePanel}
        participantCount={participants.length}
        unreadChatCount={unreadChatCount}
        activePollsCount={polls.filter((p) => !p.closed).length}
        onTriggerReaction={handleTriggerReaction}
        onLeaveMeeting={handleLeaveMeeting}
        isHost={isHost}
        isRecording={isRecording}
        onToggleRecording={isHost ? handleToggleRecording : undefined}
        recordingDurationSeconds={recDuration}
      />

      {/* Network Jitter / Reconnected Banner */}
      {networkStatus !== "ok" && (
        <div
          role="status"
          className={`absolute top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full border text-xs font-medium flex items-center gap-2 shadow-md ${
            networkStatus === "reconnecting"
              ? "bg-paper border-coral/50 text-ink"
              : "bg-paper border-moss/50 text-ink"
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              networkStatus === "reconnecting" ? "bg-coral animate-pulse" : "bg-moss"
            }`}
          />
          <span>
            {networkStatus === "reconnecting"
              ? isVietnamese
                ? "Mạng đang chập chờn, đang nối lại…"
                : "Connection unstable, reconnecting…"
              : isVietnamese
              ? "Kết nối lại thành công"
              : "Reconnected successfully"}
          </span>
        </div>
      )}

      {/* Floating Status Notification Toast */}
      {toastMessage && networkStatus === "ok" && (
        <div className="bg-paper border border-line absolute top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full text-ink text-xs flex items-center gap-2 shadow-md">
          <span className="w-2 h-2 rounded-full bg-accent" />
          <span className="font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Device Notice Pill when Hardware Blocked/Unavailable */}
      {mediaError && (
        <div className="bg-paper border border-coral/45 absolute bottom-22 left-4 z-40 max-w-sm px-4 py-3 rounded-xl text-ink text-xs shadow-md">
          <span className="text-[11px] font-semibold text-[#A34B42] dark:text-[#E59990] block mb-0.5">
            {isVietnamese ? "Thiết bị âm thanh / hình ảnh" : "Audio / Video notice"}
          </span>
          <p className="text-ink-soft leading-relaxed">{mediaError}</p>
        </div>
      )}
    </div>
  );
}

export default function MeetingRoomPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex items-center justify-center h-screen studio-canvas text-ink">
          <div className="flex flex-col items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-accent animate-pulse" />
            <span className="text-xs text-ink-soft">
              Đang khởi tạo phòng họp...
            </span>
          </div>
        </div>
      }
    >
      <MeetingRoomInner />
    </React.Suspense>
  );
}
