"use client";

import * as React from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { MeetingHeader } from "@/components/meeting/meeting-header";
import { VideoGrid } from "@/components/meeting/video-grid";
import { MeetingControls } from "@/components/meeting/meeting-controls";
import { ParticipantsPanel } from "@/components/meeting/participants-panel";
import { MeetingChatPanel } from "@/components/meeting/meeting-chat-panel";
import { MeetingInfoPanel } from "@/components/meeting/meeting-info-panel";
import { currentFeaturedMeeting, initialChatMessages, currentUser } from "@/data/mock-data";
import { Participant, ChatMessage } from "@/types";
import { MeetingStompService, StompChatMessageResponse } from "@/lib/stomp";
import { meetingApi, chatApi, ApiChatMessage } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { Wifi, Video, ShieldCheck } from "lucide-react";

function MeetingRoomInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { t, isVietnamese } = useLanguage();

  const roomId = (params?.roomId as string) || "msp-849-102";
  const customTitle = searchParams.get("title");
  const initMic = searchParams.get("mic") === "false";
  const initCam = searchParams.get("cam") === "false";
  const displayName = searchParams.get("name") || (isVietnamese ? "Bạn (Tôi)" : currentUser.name);

  const [meetingTitle, setMeetingTitle] = React.useState(
    customTitle || currentFeaturedMeeting.title
  );
  const [meetingMongoId, setMeetingMongoId] = React.useState<string | null>(null);
  const [participantId, setParticipantId] = React.useState<string | null>(null);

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
  const [messages, setMessages] = React.useState<ChatMessage[]>(initialChatMessages);
  const [durationSeconds, setDurationSeconds] = React.useState(45 * 60 + 18);
  const [toastMessage, setToastMessage] = React.useState<string | null>(
    isVietnamese ? "Đang kết nối luồng Media & WebSocket STOMP..." : "Connecting to media cluster & STOMP..."
  );
  const [stompConnected, setStompConnected] = React.useState(false);
  const [flyingReactions, setFlyingReactions] = React.useState<{ id: number; emoji: string }[]>([]);

  // Participants
  const [participants, setParticipants] = React.useState<Participant[]>(
    currentFeaturedMeeting.participants.map((p) =>
      p.id === "user-current"
        ? { ...p, name: displayName, isMuted: initMic, isCameraOff: initCam }
        : p
    )
  );

  // 1. Fetch meeting title and MongoDB id from backend
  React.useEffect(() => {
    if (roomId) {
      meetingApi
        .getMeetingByCode(roomId)
        .then((m) => {
          if (m) {
            if (m.title) setMeetingTitle(m.title);
            if (m.id) setMeetingMongoId(m.id);
          }
        })
        .catch(() => {
          // If code lookup fails, try direct id lookup
          meetingApi.getMeetingById(roomId).then((m) => {
            if (m) {
              if (m.title) setMeetingTitle(m.title);
              if (m.id) setMeetingMongoId(m.id);
            }
          }).catch(() => {});
        });
    }
  }, [roomId]);

  // 2. Join meeting API to get Participant ID & LiveKit credentials
  React.useEffect(() => {
    if (roomId) {
      meetingApi
        .joinMeeting(roomId, { displayName })
        .then((res) => {
          if (res?.participant?.id) {
            setParticipantId(res.participant.id);
          }
        })
        .catch((err) => {
          console.warn("Auto-join API notice (will proceed with fallback participant):", err);
        });
    }
  }, [roomId, displayName]);

  // 3. Request Real Webcam & Microphone on mount
  React.useEffect(() => {
    let active = true;

    async function initUserMedia() {
      if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) {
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

        setLocalStream(stream);
        setToastMessage(
          isVietnamese
            ? "Đã kết nối Camera & Micro thực tế thành công!"
            : "Real Webcam & Microphone live stream connected!"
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
        } catch (audioErr) {
          console.warn("AudioContext setup notice:", audioErr);
        }
      } catch (err: unknown) {
        console.warn("Camera/Mic not granted or unavailable, fallback to avatar mode:", err);
        setMediaError(isVietnamese ? "Không thể truy cập camera/micro, chuyển sang chế độ Avatar" : "Camera/Mic not granted, using Avatar fallback");
        setToastMessage(
          isVietnamese
            ? "Đã vào phòng ở chế độ Avatar (Chưa bật quyền Camera)"
            : "Entered room in Avatar mode (Camera permission not granted)"
        );
      }
    }

    initUserMedia();

    return () => {
      active = false;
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

  // 4. Real STOMP WebSocket Connection for In-Meeting Chat
  const stompServiceRef = React.useRef<MeetingStompService | null>(null);

  React.useEffect(() => {
    const targetRoomKey = meetingMongoId || roomId;

    const handleNewStompMessage = (msg: StompChatMessageResponse) => {
      const isCurrentUser =
        msg.sender?.displayName === displayName ||
        (participantId && msg.sender?.id === participantId);

      const mapped: ChatMessage = {
        id: msg.id || `msg-${Date.now()}`,
        senderId: msg.sender?.id || "sender",
        senderName: msg.sender?.displayName || "Participant",
        senderAvatar:
          msg.sender?.avatarUrl ||
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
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

    const stompService = new MeetingStompService(
      targetRoomKey,
      handleNewStompMessage,
      (connected) => {
        setStompConnected(connected);
        if (connected) {
          setToastMessage(
            isVietnamese
              ? "Đã kết nối STOMP WebSocket trực tiếp!"
              : "STOMP WebSocket Live connected!"
          );
        }
      }
    );

    stompServiceRef.current = stompService;

    // Connect to WebSocket with token from localStorage
    const token = typeof window !== "undefined" ? localStorage.getItem("meetspace_access_token") : null;
    stompService.connect(token || undefined);

    // Also fetch chat message history from MongoDB
    chatApi
      .getMessages(targetRoomKey)
      .then((history) => {
        if (history?.content && history.content.length > 0) {
          const mappedHistory: ChatMessage[] = history.content.map((m: ApiChatMessage) => ({
            id: m.id,
            senderId: m.sender?.participantId || "sender",
            senderName: m.sender?.displayName || "Participant",
            senderAvatar: m.sender?.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
            content: m.content,
            timestamp: m.sentAt
              ? new Date(m.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : "10:00 AM",
            isCurrentUser: m.sender?.displayName === displayName,
          }));
          setMessages(mappedHistory);
        }
      })
      .catch(() => {});

    return () => {
      stompService.disconnect();
    };
  }, [roomId, meetingMongoId, displayName, participantId, isVietnamese]);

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
      return nextMuted;
    });
  };

  // Toggle Camera
  const handleToggleCamera = async () => {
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
    setIsHandRaised((v) => {
      const next = !v;
      setParticipants((prev) =>
        prev.map((p) => (p.id === "user-current" ? { ...p, isHandRaised: next } : p))
      );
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
      senderId: participantId || currentUser.id,
      senderName: displayName,
      senderAvatar: currentUser.avatar,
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
          content,
          participantId || "host-participant"
        );
      } catch (err) {
        console.warn("REST chat fallback error:", err);
      }
    }
  };

  const handleTriggerReaction = (emoji: string) => {
    const id = Date.now() + Math.random();
    setFlyingReactions((prev) => [...prev, { id, emoji }]);
    setTimeout(() => {
      setFlyingReactions((prev) => prev.filter((r) => r.id !== id));
    }, 2000);
  };

  const handleMuteAll = () => {
    setParticipants((prev) =>
      prev.map((p) => (p.id !== "user-current" ? { ...p, isMuted: true } : p))
    );
    setToastMessage(t.allMutedToast);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleLeaveMeeting = () => {
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }
    if (screenStream) {
      screenStream.getTracks().forEach((track) => track.stop());
    }
    router.push("/dashboard");
  };

  return (
    <div className="flex flex-col h-screen w-full bg-[#141E2B] overflow-hidden select-none relative">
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
        />

        {/* Right Collapsible Panel */}
        {activePanel === "participants" && (
          <ParticipantsPanel
            participants={participants}
            onClose={() => setActivePanel(null)}
            onMuteAll={handleMuteAll}
            onInvite={() => handleTogglePanel("info")}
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
      />

      {/* Floating Status Notification Toast */}
      {toastMessage && (
        <div className="absolute top-18 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-black/85 backdrop-blur-md text-white text-xs border border-white/20 shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-top duration-300">
          <span className="w-2 h-2 rounded-full bg-[#739B85] animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Flying Floating Emoji Reactions */}
      <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden">
        {flyingReactions.map((r) => (
          <div
            key={r.id}
            className="absolute bottom-24 right-20 text-3xl animate-bounce transform -translate-y-24 transition-all opacity-90"
          >
            {r.emoji}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MeetingRoomPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex items-center justify-center h-screen bg-[#141E2B] text-white">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-white/20 border-t-[#D4A477] rounded-full animate-spin" />
            <span className="text-xs text-white/60">Đang khởi tạo phòng họp...</span>
          </div>
        </div>
      }
    >
      <MeetingRoomInner />
    </React.Suspense>
  );
}
