"use client";

import * as React from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { MeetingHeader } from "@/components/meeting/meeting-header";
import { VideoGrid } from "@/components/meeting/video-grid";
import { MeetingControls } from "@/components/meeting/meeting-controls";
import { ParticipantsPanel } from "@/components/meeting/participants-panel";
import { MeetingChatPanel } from "@/components/meeting/meeting-chat-panel";
import { MeetingInfoPanel } from "@/components/meeting/meeting-info-panel";
import { Participant, ChatMessage } from "@/types";
import { MeetingStompService, StompChatMessageResponse } from "@/lib/stomp";
import { WebRTCMeetingService, WebRTCSignal } from "@/lib/webrtc";
import { getApiBaseUrl, meetingApi, chatApi, participantApi, recordingsApi, ApiChatMessage, ApiParticipant } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

function MeetingRoomInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { t, isVietnamese } = useLanguage();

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
  const [isHandRaised, setIsHandRaised] = React.useState(false);
  const [layoutMode, setLayoutMode] = React.useState<"gallery" | "speaker">("gallery");
  const [activePanel, setActivePanel] = React.useState<"participants" | "chat" | "info" | null>(null);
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
      clientPeerIdRef.current = `peer-${
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID().slice(0, 8)
          : Math.random().toString(36).slice(2, 10)
      }`;
    }
  }, []);

  // Recording state
  const [isRecording, setIsRecording] = React.useState(false);
  const [recDuration, setRecDuration] = React.useState(0);
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const recordedChunksRef = React.useRef<Blob[]>([]);
  const recTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const recStartedAtRef = React.useRef<number>(0);

  // Waiting room & boundary states
  const [isInWaitingRoom, setIsInWaitingRoom] = React.useState(false);
  const [waitingParticipants, setWaitingParticipants] = React.useState<Participant[]>([]);
  const [roomIssue, setRoomIssue] = React.useState<"none" | "not_found" | "ended" | "full" | "rejected" | "locked" | "kicked">("none");
  const [networkStatus, setNetworkStatus] = React.useState<"ok" | "reconnecting" | "reconnected">("ok");
  const [isRoomLocked, setIsRoomLocked] = React.useState(false);
  const [isHost, setIsHost] = React.useState(false);
  const [transportProvider, setTransportProvider] = React.useState<string>("WEBRTC_MESH");

  const localStreamRef = React.useRef<MediaStream | null>(null);
  const mediaStateRef = React.useRef({
    isMuted: initMic,
    isCameraOff: initCam,
    isHandRaised: false,
  });

  React.useEffect(() => {
    localStreamRef.current = localStream;
  }, [localStream]);

  React.useEffect(() => {
    mediaStateRef.current = { isMuted, isCameraOff, isHandRaised };
  }, [isMuted, isCameraOff, isHandRaised]);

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
    if (!roomId) return;
    let active = true;

    meetingApi
      .getMeetingByCode(roomId)
      .then((m) => {
        if (!active || !m) return;
        if (m.title) setMeetingTitle(m.title);
        if (m.id) setMeetingMongoId(m.id);
        setIsRoomLocked(Boolean(m.locked));
        if (m.status === "ENDED" || m.status === "CANCELLED") {
          setRoomIssue("ended");
        }
      })
      .catch((err: unknown) => {
        meetingApi
          .getMeetingById(roomId)
          .then((m) => {
            if (!active || !m) return;
            if (m.title) setMeetingTitle(m.title);
            if (m.id) setMeetingMongoId(m.id);
            setIsRoomLocked(Boolean(m.locked));
            if (m.status === "ENDED" || m.status === "CANCELLED") {
              setRoomIssue("ended");
            }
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
  }, [roomId]);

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
    if (!roomId || roomIssue !== "none") return;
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
        if (msg.includes("locked") || msg.includes("khóa")) {
          setRoomIssue("locked");
        } else if (msg.includes("full") || msg.includes("đầy") || msg.includes("capacity")) {
          setRoomIssue("full");
        } else if (msg.includes("ended") || msg.includes("kết thúc") || msg.includes("closed")) {
          setRoomIssue("ended");
        } else if (msg.includes("rejected") || msg.includes("từ chối")) {
          setRoomIssue("rejected");
        }
      })
      .finally(() => {
        setJoinSettled(true);
      });
  }, [roomId, displayName, roomIssue]);

  // 3. Request Real Webcam & Microphone on mount
  React.useEffect(() => {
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
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: "user",
          },
          audio: true,
        });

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

        localStreamRef.current = stream;
        setLocalStream(stream);
        setMediaSettled(true);
        setMediaError(null);
        setToastMessage(
          isVietnamese
            ? "Đã kết nối Camera & Micro thành công."
            : "Camera & Microphone connected."
        );

        // Set up Web Audio API to detect real mic speaking volume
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
            const speaking = average > 25 && !initMic;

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
  }, [initCam, initMic, isVietnamese]);

  // Clean up media tracks when leaving the meeting room
  React.useEffect(() => {
    return () => {
      if (localStream) {
        localStream.getTracks().forEach((track) => track.stop());
      }
      if (screenStream) {
        screenStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [localStream, screenStream]);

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
    if (!joinSettled || !mediaSettled || roomIssue !== "none") return;
    const targetRoomKey = meetingMongoId || roomId;

    const handleNewStompMessage = (msg: StompChatMessageResponse) => {
      const isCurrentUser =
        msg.sender?.displayName === displayName ||
        (participantId && msg.sender?.id === participantId);

      const mapped: ChatMessage = {
        id: msg.id || `msg-${Date.now()}`,
        senderId: msg.sender?.id || "sender",
        senderName: msg.sender?.displayName || "Participant",
        senderAvatar: msg.sender?.avatarUrl,
        content: msg.content,
        timestamp: msg.sentAt
          ? new Date(msg.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          : new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        isCurrentUser: !!isCurrentUser,
      };

      setMessages((prev) => {
        // Prevent duplicate messages if already present
        if (prev.some((m) => m.id === mapped.id)) return prev;
        return [...prev, mapped];
      });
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
          webrtcServiceRef.current?.destroy();
          stompServiceRef.current?.disconnect();
          setRoomIssue("kicked");
        }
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
      handleWebRTCSignal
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
            ? `Đã nhận luồng Webcam trực tiếp từ ${peerName || "thành viên"}`
            : `Live WebRTC video received from ${peerName || "peer"}`
        );
      },
      (peerId) => {
        setRemoteStreams((prev) => {
          const next = { ...prev };
          delete next[peerId];
          return next;
        });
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

    // Initial fetch of chat message history from MongoDB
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

    // 3-second heartbeat sync for multi-user presence & chat fallback
    const syncTimer = setInterval(() => {
      syncChatHistory();
      syncParticipants();
    }, 3000);

    return () => {
      clearInterval(syncTimer);
      webrtc.destroy();
      stompService.disconnect();
    };
  }, [roomId, meetingMongoId, displayName, participantId, joinSettled, mediaSettled, roomIssue, isVietnamese]);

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

  // Toggle Microphone
  const handleToggleMic = () => {
    const myId = participantId || clientPeerIdRef.current;
    setIsMuted((prevMuted) => {
      const nextMuted = !prevMuted;

      if (localStream) {
        localStream.getAudioTracks().forEach((track) => {
          track.enabled = !nextMuted;
        });
      }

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
      return nextMuted;
    });
  };

  // Toggle Camera
  const handleToggleCamera = async () => {
    const myId = participantId || clientPeerIdRef.current;
    setIsCameraOff((prevOff) => {
      const nextOff = !prevOff;

      if (localStream) {
        localStream.getVideoTracks().forEach((track) => {
          track.enabled = !nextOff;
        });
      }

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
      return nextOff;
    });
  };

  // Real Screen Sharing using navigator.mediaDevices.getDisplayMedia
  const handleToggleScreenShare = async () => {
    if (!isScreenSharing) {
      if (typeof window !== "undefined" && navigator.mediaDevices?.getDisplayMedia) {
        try {
          const displayStream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: true,
          });

          setScreenStream(displayStream);
          setIsScreenSharing(true);

          displayStream.getVideoTracks()[0].onended = () => {
            setIsScreenSharing(false);
            setScreenStream(null);
            setParticipants((prev) =>
              prev.map((p) => (p.id === "user-current" ? { ...p, isScreenSharing: false } : p))
            );
          };

          setParticipants((prev) =>
            prev.map((p) => (p.id === "user-current" ? { ...p, isScreenSharing: true } : p))
          );
        } catch (err) {
          console.warn("Screen share cancelled or not allowed:", err);
        }
      }
    } else {
      if (screenStream) {
        screenStream.getTracks().forEach((t) => t.stop());
        setScreenStream(null);
      }
      setIsScreenSharing(false);
      setParticipants((prev) =>
        prev.map((p) => (p.id === "user-current" ? { ...p, isScreenSharing: false } : p))
      );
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

  const handleTogglePanel = (panel: "participants" | "chat" | "info") => {
    setActivePanel((curr) => (curr === panel ? null : panel));
  };

  const handlePin = (id: string) => {
    setPinnedId((curr) => (curr === id ? null : id));
  };

  // Send message via real WebSocket STOMP (with REST fallback)
  const handleSendMessage = async (content: string) => {
    const targetRoomKey = meetingMongoId || roomId;

    const optimisticMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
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

    // If STOMP not connected, fallback to REST API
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

  const handleLeaveMeeting = () => {
    const targetRoomKey = meetingMongoId || roomId;
    if (participantId) {
      participantApi.leaveMeeting(targetRoomKey, participantId).catch(() => {});
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    if (recTimerRef.current) {
      clearInterval(recTimerRef.current);
    }
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }
    if (screenStream) {
      screenStream.getTracks().forEach((track) => track.stop());
    }
    webrtcServiceRef.current?.destroy();
    stompServiceRef.current?.disconnect();
    router.push("/dashboard");
  };

  // Real Meeting Video & Audio Recording with MediaRecorder API
  const handleToggleRecording = async () => {
    if (!isRecording) {
      const streamToRecord = screenStream || localStream;
      if (!streamToRecord) {
        setToastMessage(
          isVietnamese
            ? "Vui lòng bật Camera hoặc Chia sẻ màn hình để bắt đầu ghi hình!"
            : "Please turn on Camera or Screen Share to record!"
        );
        return;
      }

      try {
        const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
          ? "video/webm;codecs=vp9,opus"
          : MediaRecorder.isTypeSupported("video/webm")
          ? "video/webm"
          : "video/mp4";

        const recorder = new MediaRecorder(streamToRecord, { mimeType });
        recordedChunksRef.current = [];

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            recordedChunksRef.current.push(e.data);
          }
        };

        recorder.onstop = async () => {
          const blob = new Blob(recordedChunksRef.current, { type: mimeType });
          const url = URL.createObjectURL(blob);
          const elapsedSecs = recStartedAtRef.current
            ? Math.max(1, Math.round((Date.now() - recStartedAtRef.current) / 1000))
            : 0;
          const durationFormatted = `${Math.floor(elapsedSecs / 60)
            .toString()
            .padStart(2, "0")}:${(elapsedSecs % 60).toString().padStart(2, "0")}`;

          // 1. Download file directly to user device
          const a = document.createElement("a");
          a.style.display = "none";
          a.href = url;
          a.download = `meetspace-${roomId}-${Date.now()}.webm`;
          document.body.appendChild(a);
          a.click();
          setTimeout(() => {
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
          }, 100);

          // 2. Upload to MongoDB backend storage
          try {
            const formData = new FormData();
            formData.append("file", blob, `meetspace-${roomId}.webm`);
            formData.append("meetingId", roomId);
            formData.append("title", meetingTitle);
            formData.append("hostName", displayName);
            formData.append("duration", durationFormatted);

            await recordingsApi.uploadRecording(formData);
            setToastMessage(
              isVietnamese
                ? "Đã lưu bản ghi hình vào Thư viện và Tải về máy thành công!"
                : "Recording saved to Library & Downloaded successfully!"
            );
          } catch (uploadErr) {
            console.warn("Upload recording error:", uploadErr);
            setToastMessage(
              isVietnamese
                ? "Đã tải video về máy, nhưng không tải lên được kho lưu trữ máy chủ."
                : "Downloaded locally, but failed to upload recording to server."
            );
          }
        };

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
            ? "Đang ghi hình cuộc họp (Video & Audio HD)..."
            : "Recording in progress (HD Video & Audio)..."
        );
      } catch (err) {
        console.error("Failed to start MediaRecorder:", err);
        setToastMessage(
          isVietnamese
            ? "Không thể bắt đầu ghi hình trên trình duyệt này."
            : "Failed to initialize MediaRecorder on this browser."
        );
      }
    } else {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      if (recTimerRef.current) {
        clearInterval(recTimerRef.current);
      }
      setIsRecording(false);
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

  // Boundary states: Not Found / Ended / Room Full / Rejected by Host
  if (roomIssue !== "none") {
    const issueMap = {
      not_found: {
        title: isVietnamese ? "Phòng này không tồn tại hoặc link đã sai." : "Room not found or invalid link.",
        desc: isVietnamese
          ? "Kiểm tra lại mã chuyến họp hoặc nhờ người tổ chức gửi lại đường dẫn mới."
          : "Double-check the room code or ask the host for an updated link.",
      },
      ended: {
        title: isVietnamese ? "Phòng họp này đã kết thúc." : "This meeting has ended.",
        desc: isVietnamese
          ? "Chuyến họp đã cập bến và đóng cửa. Bạn có thể mở phòng mới hoặc xem lại lịch sử."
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
        title: isVietnamese ? "Phòng họp này đang được chủ phòng khóa." : "This meeting room is locked.",
        desc: isVietnamese
          ? "Chủ phòng đã tạm khóa cửa phòng và không nhận thêm người mới lúc này."
          : "The host has locked this room and it is not accepting new entrants right now.",
      },
      kicked: {
        title: isVietnamese ? "Bạn đã được mời rời khỏi phòng họp." : "You were removed from the meeting.",
        desc: isVietnamese
          ? "Chủ phòng hoặc điều phối viên đã kết thúc phiên tham gia của bạn trong chuyến họp này."
          : "The host or a moderator ended your session in this room.",
      },
    };
    const info = issueMap[roomIssue];
    return (
      <div className="min-h-screen w-full bg-room text-paper flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-room-soft border border-paper/15 rounded-sm p-8 space-y-5 shadow-hard-room">
          <span className="inline-block font-mono text-[11px] uppercase tracking-wider px-2 py-0.5 border border-danger/60 bg-danger/20 text-paper rounded-sm">
            CHUYẾN {roomId.toUpperCase()}
          </span>
          <h1 className="font-editorial text-2xl font-medium text-paper leading-snug">
            {info.title}
          </h1>
          <p className="text-xs text-paper/70 leading-relaxed">{info.desc}</p>
          <div className="flex items-center gap-3 pt-2">
            <Button variant="accent" onClick={() => router.push("/meetings")} className="flex-1 text-xs">
              {isVietnamese ? "Về bảng giờ họp" : "Back to timetable"}
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push("/join")}
              className="flex-1 text-xs bg-room text-paper border-paper/30 hover:bg-room-soft"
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
      <div className="min-h-screen w-full bg-room text-paper flex flex-col items-center justify-center p-6 relative overflow-hidden">
        <div className="max-w-md w-full bg-room-soft border border-paper/15 rounded-sm p-8 flex flex-col items-center text-center space-y-6 relative z-10 shadow-hard-room">
          <div className="w-12 h-12 rounded-sm bg-accent/15 border border-accent flex items-center justify-center">
            <span className="w-3 h-3 rounded-full bg-accent animate-led-breathe" />
          </div>

          <div className="space-y-1.5">
            <h2 className="font-editorial text-2xl font-medium text-paper tracking-tight">{meetingTitle}</h2>
            <p className="font-mono text-xs text-paper/65 uppercase tracking-wider">CHUYẾN {roomId.toUpperCase()}</p>
          </div>

          <div className="p-4 rounded-sm bg-room border border-paper/15 w-full space-y-2 text-left">
            <p className="text-xs font-semibold text-paper">
              {isVietnamese ? "Vui lòng đợi trong phòng chờ" : "Please wait in the waiting room"}
            </p>
            <p className="text-xs text-paper/70 leading-relaxed">
              {isVietnamese
                ? "Chủ phòng (Host) đã bật chế độ phòng chờ. Bạn sẽ được tự động đưa vào cuộc họp ngay khi được duyệt..."
                : "The host has enabled the waiting room. You will automatically join as soon as you are admitted..."}
            </p>
          </div>

          {/* User Self Camera Preview while waiting */}
          <div className="w-56 h-36 rounded-sm bg-room overflow-hidden relative border border-paper/20 flex items-center justify-center">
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
              <div className="w-full h-full flex items-center justify-center font-mono text-xs text-paper/60">
                {isVietnamese ? "Camera đã tắt" : "Camera off"}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 w-full">
            <Button
              onClick={handleToggleMic}
              variant="outline"
              className="flex-1 bg-room border-paper/25 text-paper hover:bg-room-soft text-xs h-10"
            >
              {isMuted ? (isVietnamese ? "Bật Mic" : "Unmute") : (isVietnamese ? "Tắt Mic" : "Mute")}
            </Button>
            <Button
              onClick={handleToggleCamera}
              variant="outline"
              className="flex-1 bg-room border-paper/25 text-paper hover:bg-room-soft text-xs h-10"
            >
              {isCameraOff ? (isVietnamese ? "Bật Cam" : "Start Cam") : (isVietnamese ? "Tắt Cam" : "Stop Cam")}
            </Button>
          </div>

          <Button
            onClick={() => router.push("/meetings")}
            variant="destructive"
            className="w-full text-xs font-medium h-10"
          >
            {isVietnamese ? "Rời khỏi phòng chờ" : "Leave Waiting Room"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="room-surface flex flex-col h-screen w-full bg-room text-paper overflow-hidden select-none relative">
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
      />

      {/* Main Conference Content & Right Collapsible Panels */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Main Video Area with Real Webcam & Screen streams */}
        <VideoGrid
          participants={participants}
          layoutMode={layoutMode}
          pinnedId={pinnedId}
          onPin={handlePin}
          isScreenSharing={isScreenSharing}
          screenSharerName={displayName}
          localStream={localStream}
          screenStream={screenStream}
          remoteStreams={remoteStreams}
        />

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
            onClose={() => setActivePanel(null)}
            stompConnected={stompConnected}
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
        isHandRaised={isHandRaised}
        onToggleHand={handleToggleHand}
        activePanel={activePanel}
        onTogglePanel={handleTogglePanel}
        participantCount={participants.length}
        unreadChatCount={activePanel !== "chat" ? 2 : 0}
        onTriggerReaction={handleTriggerReaction}
        onLeaveMeeting={handleLeaveMeeting}
        isRecording={isRecording}
        onToggleRecording={handleToggleRecording}
        recordingDurationSeconds={recDuration}
      />

      {/* Network Jitter / Reconnected Banner */}
      {networkStatus !== "ok" && (
        <div
          role="status"
          className={`absolute top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-sm border font-mono text-xs flex items-center gap-2 shadow-hard-room ${
            networkStatus === "reconnecting"
              ? "bg-room-soft border-accent text-paper"
              : "bg-room-soft border-moss text-paper"
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              networkStatus === "reconnecting" ? "bg-accent animate-led-breathe" : "bg-moss"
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
        <div className="bg-room-soft border border-paper/20 absolute top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-sm text-paper text-xs flex items-center gap-2.5 shadow-hard-room">
          <span className="w-2 h-2 rounded-full bg-moss" />
          <span className="font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Device Notice Pill when Hardware Blocked/Unavailable */}
      {mediaError && (
        <div className="bg-room-soft border border-danger/60 absolute bottom-22 left-4 z-40 max-w-sm px-3.5 py-2.5 rounded-sm text-paper text-xs shadow-hard-room">
          <span className="font-mono text-[10px] uppercase tracking-wider text-accent block mb-0.5">
            {isVietnamese ? "Thiết bị âm thanh / hình ảnh" : "Audio / Video Notice"}
          </span>
          <p className="text-paper/85 leading-relaxed">{mediaError}</p>
        </div>
      )}
    </div>
  );
}

export default function MeetingRoomPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex items-center justify-center h-screen bg-room text-paper">
          <div className="flex flex-col items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-accent animate-led-breathe" />
            <span className="font-mono text-xs text-paper/75 uppercase tracking-wider">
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
