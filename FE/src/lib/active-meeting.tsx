"use client";

import * as React from "react";
import { toast } from "sonner";
import { getApiBaseUrl, meetingApi, participantApi } from "@/lib/api";
import { normalizeRoomCode } from "@/lib/utils";

export interface ActiveMeetingSession {
  roomId: string;
  meetingMongoId?: string;
  title: string;
  displayName: string;
  isHost: boolean;
  participantId?: string;
  enteredAt: number;
  minimized: boolean;
}

interface ActiveMeetingContextValue {
  activeMeeting: ActiveMeetingSession | null;
  enterMeeting: (
    session: Omit<ActiveMeetingSession, "minimized" | "enteredAt"> & { enteredAt?: number }
  ) => void;
  minimizeMeeting: () => void;
  clearActiveMeeting: () => void;
  endOrLeaveActiveMeeting: (mode?: "self" | "all") => Promise<void>;
  isBlockedFromAction: (targetRoomCode?: string) => boolean;
  notifyBlocked: (isVietnamese?: boolean) => void;
}

const STORAGE_KEY = "meetspace_active_meeting_session";

let cachedRaw: string | null = null;
let cachedSession: ActiveMeetingSession | null = null;
const listeners = new Set<() => void>();

function notifyStoreListeners() {
  listeners.forEach((cb) => cb());
}

function getClientSnapshot(): ActiveMeetingSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedSession;
    cachedRaw = raw;
    if (!raw) {
      cachedSession = null;
      return null;
    }
    const parsed = JSON.parse(raw) as ActiveMeetingSession;
    cachedSession = parsed?.roomId ? parsed : null;
    return cachedSession;
  } catch {
    cachedRaw = null;
    cachedSession = null;
    return null;
  }
}

function getServerSnapshot(): ActiveMeetingSession | null {
  return null;
}

function subscribeStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function writeStoredSession(session: ActiveMeetingSession | null) {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      cachedRaw = null;
      cachedSession = null;
    } else {
      const serialized = JSON.stringify(session);
      window.sessionStorage.setItem(STORAGE_KEY, serialized);
      cachedRaw = serialized;
      cachedSession = session;
    }
    notifyStoreListeners();
  } catch {
    // Ignore storage errors
  }
}

const ActiveMeetingContext = React.createContext<ActiveMeetingContextValue | null>(null);

export function ActiveMeetingProvider({ children }: { children: React.ReactNode }) {
  const activeMeeting = React.useSyncExternalStore(
    subscribeStore,
    getClientSnapshot,
    getServerSnapshot
  );

  const enterMeeting = React.useCallback(
    (session: Omit<ActiveMeetingSession, "minimized" | "enteredAt"> & { enteredAt?: number }) => {
      const prev = getClientSnapshot();
      const isSame =
        prev &&
        normalizeRoomCode(prev.roomId).toLowerCase() ===
          normalizeRoomCode(session.roomId).toLowerCase();
      const next: ActiveMeetingSession = {
        ...session,
        enteredAt: session.enteredAt ?? (isSame ? prev.enteredAt : Date.now()),
        minimized: false,
      };
      writeStoredSession(next);
    },
    []
  );

  const minimizeMeeting = React.useCallback(() => {
    const prev = getClientSnapshot();
    if (!prev) return;
    writeStoredSession({ ...prev, minimized: true });
  }, []);

  const clearActiveMeeting = React.useCallback(() => {
    writeStoredSession(null);
  }, []);

  const endOrLeaveActiveMeeting = React.useCallback(async (mode?: "self" | "all") => {
    const current = getClientSnapshot();
    if (!current) {
      clearActiveMeeting();
      return;
    }

    const key = current.meetingMongoId || current.roomId;
    const shouldEndAll = mode === "all" || (mode === undefined && current.isHost);
    try {
      if (shouldEndAll && current.isHost) {
        const signalBody = JSON.stringify({
          type: "room-ended",
          senderId: current.participantId || "host",
          senderName: current.displayName || "Chủ phòng",
        });
        await Promise.allSettled([
          fetch(`${getApiBaseUrl()}/meetings/${encodeURIComponent(key)}/webrtc/signal`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: signalBody,
          }),
          meetingApi.endMeeting(key),
        ]);
      } else if (current.participantId) {
        await participantApi.leaveMeeting(key, current.participantId).catch(() => {});
      } else if (current.isHost) {
        await meetingApi.endMeeting(key).catch(() => {});
      }
    } finally {
      clearActiveMeeting();
    }
  }, [clearActiveMeeting]);

  const isBlockedFromAction = React.useCallback(
    (targetRoomCode?: string) => {
      if (!activeMeeting) return false;
      if (!targetRoomCode) return true;
      const currentNorm = normalizeRoomCode(activeMeeting.roomId).toLowerCase();
      const targetNorm = normalizeRoomCode(targetRoomCode).toLowerCase();
      return currentNorm !== targetNorm;
    },
    [activeMeeting]
  );

  const notifyBlocked = React.useCallback(
    (isVietnamese = true) => {
      if (!activeMeeting) return;
      toast.warning(
        isVietnamese
          ? `Bạn đang trong cuộc họp "${activeMeeting.title}" (${activeMeeting.roomId})`
          : `You are currently in "${activeMeeting.title}" (${activeMeeting.roomId})`,
        {
          description: isVietnamese
            ? "Hãy quay lại phòng hoặc kết thúc cuộc họp hiện tại trước khi tạo hay tham gia phòng khác."
            : "Return to or end your active meeting before creating or joining another room.",
        }
      );
    },
    [activeMeeting]
  );

  // While minimized outside the room, periodically verify if room ended (by host or auto-scheduler)
  React.useEffect(() => {
    if (!activeMeeting?.minimized) return;
    let active = true;
    const roomCode = activeMeeting.roomId;
    const title = activeMeeting.title;

    const checkStatus = async () => {
      try {
        const m = await meetingApi.getMeetingByCode(roomCode);
        if (!active) return;
        if (m && (m.status === "ENDED" || m.status === "CANCELLED")) {
          clearActiveMeeting();
          toast.info(`Cuộc họp "${title}" đã kết thúc.`);
        }
      } catch {
        // Ignore transient network errors
      }
    };

    void checkStatus();
    const timer = window.setInterval(checkStatus, 8000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [activeMeeting?.minimized, activeMeeting?.roomId, activeMeeting?.title, clearActiveMeeting]);

  const value = React.useMemo<ActiveMeetingContextValue>(
    () => ({
      activeMeeting,
      enterMeeting,
      minimizeMeeting,
      clearActiveMeeting,
      endOrLeaveActiveMeeting,
      isBlockedFromAction,
      notifyBlocked,
    }),
    [
      activeMeeting,
      enterMeeting,
      minimizeMeeting,
      clearActiveMeeting,
      endOrLeaveActiveMeeting,
      isBlockedFromAction,
      notifyBlocked,
    ]
  );

  return (
    <ActiveMeetingContext.Provider value={value}>
      {children}
    </ActiveMeetingContext.Provider>
  );
}

export function useActiveMeeting(): ActiveMeetingContextValue {
  const ctx = React.useContext(ActiveMeetingContext);
  if (!ctx) {
    throw new Error("useActiveMeeting must be used within ActiveMeetingProvider");
  }
  return ctx;
}
