/**
 * MeetSpace API Client Layer
 * Connects Next.js Frontend directly to Spring Boot + MongoDB Backend (http://localhost:8080/api/v1)
 */

export function getApiBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== "undefined") {
    // When running in client browser (localhost, ngrok, LAN), proxy through Next.js rewrite
    return "/api/v1";
  }
  return process.env.BACKEND_INTERNAL_URL
    ? `${process.env.BACKEND_INTERNAL_URL}/api/v1`
    : "http://localhost:8080/api/v1";
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  timestamp?: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface AdminOverviewResponse {
  totalUsers: number;
  enabledUsers: number;
  disabledUsers: number;
  totalMeetings: number;
  scheduledMeetings: number;
  liveMeetings: number;
  endedMeetings: number;
  cancelledMeetings: number;
  totalRecordings: number;
}

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
  accountRole: "ADMIN" | "USER";
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminMeeting {
  id: string;
  meetingCode: string;
  title: string;
  description?: string;
  meetingType: "INSTANT" | "SCHEDULED";
  status: "SCHEDULED" | "LIVE" | "ENDED" | "CANCELLED";
  visibility: "PUBLIC" | "LINK_ACCESS" | "RESTRICTED";
  hostId?: string;
  hostName?: string;
  hostEmail?: string;
  scheduledStartAt?: string;
  scheduledEndAt?: string;
  startedAt?: string;
  endedAt?: string;
  locked: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminRecording {
  id: string;
  meetingId: string;
  title: string;
  hostName: string;
  contentType?: string;
  fileSizeBytes: number;
  duration?: string;
  views: number;
  createdAt?: string;
}

export interface AdminAuditLog {
  id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  targetId: string;
  details?: string;
  occurredAt: string;
}

export interface ApiUser {
  id: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
  bio?: string;
  emailNotifs?: boolean;
  reminderNotifs?: boolean;
  pushNotifs?: boolean;
  accountRole: string;
  createdAt?: string;
}

export interface ApiSession {
  id: string;
  createdAt?: string;
  expiresAt?: string;
  current: boolean;
}

export interface ApiMeeting {
  id: string;
  meetingCode: string;
  title: string;
  description?: string;
  meetingType: "INSTANT" | "SCHEDULED";
  status: "SCHEDULED" | "LIVE" | "ENDED" | "CANCELLED";
  visibility: "PUBLIC" | "LINK_ACCESS" | "RESTRICTED";
  hasPassword?: boolean;
  scheduledStartAt?: string;
  scheduledEndAt?: string;
  startedAt?: string;
  endedAt?: string;
  waitingRoomEnabled?: boolean;
  allowGuest?: boolean;
  allowChat?: boolean;
  allowScreenShare?: boolean;
  allowRecording?: boolean;
  locked?: boolean;
  host: ApiUser;
  participantCount?: number;
  createdAt?: string;
}

export interface ApiParticipant {
  id: string;
  meetingId: string;
  userId?: string;
  displayName: string;
  email?: string;
  role: "HOST" | "CO_HOST" | "PARTICIPANT";
  status: "WAITING" | "JOINED" | "LEFT" | "REMOVED";
  joinedAt?: string;
  leftAt?: string;
}

export interface ApiChatAttachment {
  id: string;
  name: string;
  size: string;
  sizeBytes: number;
  contentType: string;
  url: string;
  image: boolean;
}

export interface ApiChatMessage {
  id: string;
  meetingId: string;
  sender?: {
    participantId: string;
    displayName: string;
    avatarUrl?: string;
  };
  content: string;
  messageType: "TEXT" | "SYSTEM" | "ACTION" | "FILE";
  attachment?: ApiChatAttachment | null;
  sentAt: string;
}

export function resolveAttachmentUrl(rawUrl?: string, download = false): string {
  if (!rawUrl) return "";
  const base = getApiBaseUrl().replace(/\/api\/v1\/?$/, "");
  const full = /^https?:\/\//i.test(rawUrl) ? rawUrl : `${base}${rawUrl}`;
  if (!download) return full;
  return full.includes("?") ? `${full}&download=true` : `${full}?download=true`;
}

export interface CreateInstantMeetingPayload {
  title?: string;
  allowChat?: boolean;
  allowScreenShare?: boolean;
  allowGuest?: boolean;
  waitingRoomEnabled?: boolean;
}

export interface CreateScheduledMeetingPayload {
  title: string;
  description?: string;
  scheduledStartAt: string;
  scheduledEndAt: string;
  visibility?: "PUBLIC" | "LINK_ACCESS" | "RESTRICTED";
  meetingPassword?: string;
  waitingRoomEnabled?: boolean;
  allowGuest?: boolean;
  allowChat?: boolean;
  allowScreenShare?: boolean;
  allowRecording?: boolean;
}

// Token storage helpers
export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("meetspace_access_token");
}

export function setStoredToken(token: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem("meetspace_access_token", token);
}

export function clearStoredToken() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("meetspace_access_token");
}

function isTokenExpired(token: string): boolean {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (typeof payload.exp !== "number") return false;
    return payload.exp * 1000 <= Date.now() + 10_000;
  } catch {
    return false;
  }
}

let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        const fresh = data?.data?.accessToken;
        if (fresh) {
          setStoredToken(fresh);
          return fresh;
        }
      }
    } catch {
      // Ignore refresh failure
    } finally {
      refreshPromise = null;
    }
    return "";
  })();
  return refreshPromise;
}

export async function ensureDemoToken(): Promise<string> {
  const existing = getStoredToken();
  if (existing && !isTokenExpired(existing)) return existing;
  try {
    const res = await fetch(`${getApiBaseUrl()}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "alex@meetspace.io", password: "Password123!" }),
      credentials: "include",
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.data?.accessToken) {
        setStoredToken(data.data.accessToken);
        return data.data.accessToken;
      }
    }
  } catch {
    // Backend offline or unreachable
  }
  return "";
}

function isPublicGuestEndpoint(endpoint: string, method = "GET"): boolean {
  const m = method.toUpperCase();
  if (endpoint.startsWith("/auth")) return true;
  if (m === "GET" && (endpoint.startsWith("/meetings") || endpoint.startsWith("/recordings"))) return true;
  if (
    m === "POST" &&
    (endpoint.includes("/join") ||
      endpoint.includes("/participants/leave") ||
      endpoint.includes("/messages") ||
      endpoint.includes("/polls") ||
      endpoint.includes("/whiteboard") ||
      endpoint.includes("/webrtc/"))
  ) {
    return true;
  }
  return false;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  hasRetried = false,
  allowDemoFallback = true
): Promise<T> {
  let token = getStoredToken();

  if (token && isTokenExpired(token)) {
    clearStoredToken();
    token = (await refreshAccessToken()) || (
      allowDemoFallback && !isPublicGuestEndpoint(endpoint, options.method) ? await ensureDemoToken() : null
    );
  } else if (!token && !isPublicGuestEndpoint(endpoint, options.method)) {
    token = (await refreshAccessToken()) || (allowDemoFallback ? await ensureDemoToken() : null);
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${getApiBaseUrl()}${endpoint}`, {
    ...options,
    headers,
    credentials: "include", // Include HttpOnly refresh cookies
  });

  if (res.status === 401 && !hasRetried && !endpoint.startsWith("/auth")) {
    clearStoredToken();
    const recoveredToken = (await refreshAccessToken()) || (allowDemoFallback ? await ensureDemoToken() : "");
    if (recoveredToken) {
      return request<T>(endpoint, options, true, allowDemoFallback);
    }
  }

  if (!res.ok) {
    let errorMsg = `HTTP Error: ${res.status}`;
    try {
      const errJson = await res.json();
      errorMsg = errJson.message || errorMsg;
    } catch {
      // Fallback to text or default
    }
    throw new Error(errorMsg);
  }

  const json: ApiResponse<T> = await res.json();
  return json.data;
}

// 1. Auth API
export const authApi = {
  login: async (email: string, password: string) => {
    const data = await request<{ accessToken: string; user: ApiUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.accessToken);
    return data;
  },

  register: async (fullName: string, email: string, password: string) => {
    const data = await request<{ accessToken: string; user: ApiUser }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ fullName, email, password }),
    });
    setStoredToken(data.accessToken);
    return data;
  },

  loginOAuth: async (provider: "google" | "github", payload: { email: string; fullName: string; avatarUrl?: string; providerId?: string }) => {
    const data = await request<{ accessToken: string; user: ApiUser }>(`/auth/oauth/${provider}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setStoredToken(data.accessToken);
    return data;
  },

  getMe: async (): Promise<ApiUser> => {
    return request<ApiUser>("/users/me");
  },

  getMeStrict: async (): Promise<ApiUser> => {
    return request<ApiUser>("/users/me", {}, false, false);
  },

  logout: async () => {
    try {
      await request("/auth/logout", { method: "POST" });
    } finally {
      clearStoredToken();
    }
  },

  forgotPassword: async (email: string): Promise<{ devResetToken?: string }> => {
    return request<{ devResetToken?: string }>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  resetPassword: async (token: string, newPassword: string): Promise<void> => {
    return request<void>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, newPassword }),
    });
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<void> => {
    return request<void>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  getSessions: async (): Promise<ApiSession[]> => {
    return request<ApiSession[]>("/auth/sessions");
  },

  revokeSession: async (sessionId: string): Promise<void> => {
    return request<void>(`/auth/sessions/${sessionId}`, { method: "DELETE" });
  },
};

export const adminApi = {
  getOverview: async (): Promise<AdminOverviewResponse> => {
    return request<AdminOverviewResponse>("/admin/overview", {}, false, false);
  },
  listUsers: async (params: {
    page?: number;
    size?: number;
    keyword?: string;
    role?: "ADMIN" | "USER";
    enabled?: boolean;
  } = {}): Promise<PageResponse<AdminUser>> => {
    const query = new URLSearchParams();
    query.set("page", String(params.page ?? 0));
    query.set("size", String(params.size ?? 20));
    query.set("sort", "createdAt,desc");
    if (params.keyword) query.set("keyword", params.keyword);
    if (params.role) query.set("role", params.role);
    if (params.enabled !== undefined) query.set("enabled", String(params.enabled));
    return request<PageResponse<AdminUser>>(`/admin/users?${query.toString()}`, {}, false, false);
  },
  getUser: async (id: string): Promise<AdminUser> => {
    return request<AdminUser>(`/admin/users/${encodeURIComponent(id)}`, {}, false, false);
  },
  setUserEnabled: async (id: string, enabled: boolean): Promise<AdminUser> => {
    return request<AdminUser>(`/admin/users/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ enabled }),
    }, false, false);
  },
  listMeetings: async (params: {
    page?: number;
    size?: number;
    keyword?: string;
    status?: AdminMeeting["status"];
    hostId?: string;
    from?: string;
    to?: string;
  } = {}): Promise<PageResponse<AdminMeeting>> => {
    const query = new URLSearchParams();
    query.set("page", String(params.page ?? 0));
    query.set("size", String(params.size ?? 20));
    query.set("sort", "createdAt,desc");
    if (params.keyword) query.set("keyword", params.keyword);
    if (params.status) query.set("status", params.status);
    if (params.hostId) query.set("hostId", params.hostId);
    if (params.from) query.set("from", params.from);
    if (params.to) query.set("to", params.to);
    return request<PageResponse<AdminMeeting>>(`/admin/meetings?${query.toString()}`, {}, false, false);
  },
  getMeeting: async (id: string): Promise<AdminMeeting> => {
    return request<AdminMeeting>(`/admin/meetings/${encodeURIComponent(id)}`, {}, false, false);
  },
  listRecordings: async (params: {
    page?: number;
    size?: number;
    keyword?: string;
    meetingId?: string;
    from?: string;
    to?: string;
  } = {}): Promise<PageResponse<AdminRecording>> => {
    const query = new URLSearchParams();
    query.set("page", String(params.page ?? 0));
    query.set("size", String(params.size ?? 20));
    query.set("sort", "createdAt,desc");
    if (params.keyword) query.set("keyword", params.keyword);
    if (params.meetingId) query.set("meetingId", params.meetingId);
    if (params.from) query.set("from", params.from);
    if (params.to) query.set("to", params.to);
    return request<PageResponse<AdminRecording>>(`/admin/recordings?${query.toString()}`, {}, false, false);
  },
  listAuditLogs: async (params: {
    page?: number;
    size?: number;
    actorId?: string;
    action?: string;
    targetId?: string;
    from?: string;
    to?: string;
  } = {}): Promise<PageResponse<AdminAuditLog>> => {
    const query = new URLSearchParams();
    query.set("page", String(params.page ?? 0));
    query.set("size", String(params.size ?? 20));
    query.set("sort", "occurredAt,desc");
    if (params.actorId) query.set("actorId", params.actorId);
    if (params.action) query.set("action", params.action);
    if (params.targetId) query.set("targetId", params.targetId);
    if (params.from) query.set("from", params.from);
    if (params.to) query.set("to", params.to);
    return request<PageResponse<AdminAuditLog>>(`/admin/audit-logs?${query.toString()}`, {}, false, false);
  },
};

// 2. Meeting API
export const meetingApi = {
  getMeetings: async (params?: {
    scope?: "mine24h" | "mine" | "all";
    status?: string;
    search?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<ApiMeeting>> => {
    const searchParams = new URLSearchParams();
    if (params?.scope) searchParams.append("scope", params.scope);
    if (params?.status) searchParams.append("status", params.status);
    if (params?.search) searchParams.append("search", params.search);
    if (params?.page !== undefined) searchParams.append("page", params.page.toString());
    if (params?.size !== undefined) searchParams.append("size", params.size.toString());

    const qs = searchParams.toString() ? `?${searchParams.toString()}` : "";
    return request<PageResponse<ApiMeeting>>(`/meetings${qs}`);
  },

  getHistory: async (params?: { page?: number; size?: number }): Promise<PageResponse<ApiMeeting>> => {
    const searchParams = new URLSearchParams();
    if (params?.page !== undefined) searchParams.append("page", params.page.toString());
    if (params?.size !== undefined) searchParams.append("size", params.size.toString());
    const qs = searchParams.toString() ? `?${searchParams.toString()}` : "";
    return request<PageResponse<ApiMeeting>>(`/meetings/history${qs}`);
  },

  getMeetingById: async (meetingId: string): Promise<ApiMeeting> => {
    return request<ApiMeeting>(`/meetings/${meetingId}`);
  },

  getMeetingByCode: async (code: string): Promise<ApiMeeting> => {
    return request<ApiMeeting>(`/meetings/code/${code}`);
  },

  createInstantMeeting: async (payload: CreateInstantMeetingPayload): Promise<ApiMeeting> => {
    return request<ApiMeeting>("/meetings/instant", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  createScheduledMeeting: async (payload: CreateScheduledMeetingPayload): Promise<ApiMeeting> => {
    return request<ApiMeeting>("/meetings/scheduled", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  startMeeting: async (meetingId: string): Promise<ApiMeeting> => {
    return request<ApiMeeting>(`/meetings/${meetingId}/start`, { method: "POST" });
  },

  endMeeting: async (meetingId: string): Promise<ApiMeeting> => {
    return request<ApiMeeting>(`/meetings/${meetingId}/end`, { method: "POST" });
  },

  cancelMeeting: async (meetingId: string): Promise<ApiMeeting> => {
    return request<ApiMeeting>(`/meetings/${meetingId}/cancel`, { method: "POST" });
  },

  setRoomLock: async (meetingId: string, locked: boolean): Promise<ApiMeeting> => {
    return request<ApiMeeting>(`/meetings/${meetingId}/lock?locked=${locked}`, {
      method: "POST",
    });
  },

  inviteByEmail: async (meetingId: string, email: string, joinUrl?: string): Promise<void> => {
    const qs = new URLSearchParams({ email });
    if (joinUrl) qs.append("joinUrl", joinUrl);
    return request<void>(`/meetings/${meetingId}/invite?${qs.toString()}`, {
      method: "POST",
    });
  },

  joinMeeting: async (meetingId: string, payload: { displayName: string; meetingPassword?: string }) => {
    return request<{
      participant: ApiParticipant;
      connection: {
        provider: string;
        serverUrl: string;
        roomName: string;
        token: string | null;
      };
    }>(`/meetings/${meetingId}/join`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

// 3. Chat API
export const chatApi = {
  getMessages: async (meetingId: string, page = 0, size = 50): Promise<PageResponse<ApiChatMessage>> => {
    return request<PageResponse<ApiChatMessage>>(`/meetings/${meetingId}/messages?page=${page}&size=${size}`);
  },

  sendMessage: async (meetingId: string, participantId: string, content: string, messageType = "TEXT"): Promise<ApiChatMessage> => {
    const qs = participantId ? `?participantId=${encodeURIComponent(participantId)}` : "";
    return request<ApiChatMessage>(`/meetings/${meetingId}/messages${qs}`, {
      method: "POST",
      body: JSON.stringify({ content, messageType }),
    });
  },

  uploadAttachment: async (
    meetingId: string,
    file: File,
    options?: { participantId?: string; senderName?: string; caption?: string }
  ): Promise<ApiChatMessage> => {
    const token = getStoredToken();
    const formData = new FormData();
    formData.append("file", file);
    if (options?.participantId) formData.append("participantId", options.participantId);
    if (options?.senderName) formData.append("senderName", options.senderName);
    if (options?.caption) formData.append("caption", options.caption);

    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${getApiBaseUrl()}/meetings/${encodeURIComponent(meetingId)}/messages/upload`, {
      method: "POST",
      headers,
      body: formData,
      credentials: "include",
    });

    if (!res.ok) {
      let msg = `Tải tệp thất bại (${res.status})`;
      try {
        const errJson = await res.json();
        msg = errJson.message || msg;
      } catch {}
      throw new Error(msg);
    }

    const json: ApiResponse<ApiChatMessage> = await res.json();
    return json.data;
  },
};

// 3b. Live Polls API
export const pollApi = {
  listPolls: async (meetingId: string): Promise<import("@/types").PollItem[]> => {
    return request<import("@/types").PollItem[]>(`/meetings/${encodeURIComponent(meetingId)}/polls`);
  },

  createPoll: async (
    meetingId: string,
    payload: {
      question: string;
      options: string[];
      allowMultiple?: boolean;
      createdById?: string;
      createdByName?: string;
    }
  ): Promise<import("@/types").PollItem> => {
    return request<import("@/types").PollItem>(`/meetings/${encodeURIComponent(meetingId)}/polls`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  vote: async (
    meetingId: string,
    pollId: string,
    voterId: string,
    optionIds: string[]
  ): Promise<import("@/types").PollItem> => {
    return request<import("@/types").PollItem>(
      `/meetings/${encodeURIComponent(meetingId)}/polls/${encodeURIComponent(pollId)}/vote`,
      {
        method: "POST",
        body: JSON.stringify({ voterId, optionIds }),
      }
    );
  },

  closePoll: async (meetingId: string, pollId: string): Promise<import("@/types").PollItem> => {
    return request<import("@/types").PollItem>(
      `/meetings/${encodeURIComponent(meetingId)}/polls/${encodeURIComponent(pollId)}/close`,
      { method: "POST" }
    );
  },
};

// 3c. Collaborative Whiteboard API
export const whiteboardApi = {
  getElements: async (meetingId: string): Promise<import("@/types").WhiteboardElement[]> => {
    return request<import("@/types").WhiteboardElement[]>(
      `/meetings/${encodeURIComponent(meetingId)}/whiteboard`
    );
  },

  sendEvent: async (
    meetingId: string,
    event: import("@/types").WhiteboardEventMessage
  ): Promise<import("@/types").WhiteboardEventMessage> => {
    return request<import("@/types").WhiteboardEventMessage>(
      `/meetings/${encodeURIComponent(meetingId)}/whiteboard/events`,
      {
        method: "POST",
        body: JSON.stringify(event),
      }
    );
  },
};

// 4. Participant API
export const participantApi = {
  getParticipants: async (meetingId: string): Promise<ApiParticipant[]> => {
    return request<ApiParticipant[]>(`/meetings/${meetingId}/participants`);
  },

  leaveMeeting: async (meetingId: string, participantId: string) => {
    return request<void>(`/meetings/${meetingId}/participants/leave?participantId=${participantId}`, {
      method: "POST",
    });
  },

  admitParticipant: async (meetingId: string, participantId: string): Promise<ApiParticipant> => {
    return request<ApiParticipant>(`/meetings/${meetingId}/participants/${participantId}/admit`, {
      method: "POST",
    });
  },

  removeParticipant: async (meetingId: string, participantId: string): Promise<void> => {
    return request<void>(`/meetings/${meetingId}/participants/${participantId}`, {
      method: "DELETE",
    });
  },
};

// 5. User API
export const userApi = {
  searchUsers: async (query?: string, page = 0, size = 20): Promise<PageResponse<ApiUser>> => {
    const qs = query ? `?query=${encodeURIComponent(query)}&page=${page}&size=${size}` : `?page=${page}&size=${size}`;
    return request<PageResponse<ApiUser>>(`/users/search${qs}`);
  },

  updateProfile: async (data: {
    fullName?: string;
    avatarUrl?: string;
    bio?: string;
    emailNotifs?: boolean;
    reminderNotifs?: boolean;
    pushNotifs?: boolean;
  }): Promise<ApiUser> => {
    return request<ApiUser>("/users/me", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  uploadAvatar: async (file: File): Promise<ApiUser> => {
    const token = getStoredToken();
    const formData = new FormData();
    formData.append("file", file);
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${getApiBaseUrl()}/users/me/avatar`, {
      method: "POST",
      headers,
      body: formData,
      credentials: "include",
    });
    if (!res.ok) {
      let msg = `Avatar upload failed (${res.status})`;
      try {
        const errJson = await res.json();
        msg = errJson.message || msg;
      } catch {}
      throw new Error(msg);
    }
    const json: ApiResponse<ApiUser> = await res.json();
    return json.data;
  },
};

// 6. Recordings API
export interface ApiRecording {
  id: string;
  meetingId: string;
  title: string;
  hostName: string;
  fileName: string;
  streamUrl: string;
  downloadUrl: string;
  fileSize: string;
  fileSizeBytes: number;
  duration: string;
  views: number;
  createdAt: string;
}

export const recordingsApi = {
  uploadRecording: async (formData: FormData): Promise<ApiRecording> => {
    const token = getStoredToken();
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${getApiBaseUrl()}/recordings/upload`, {
      method: "POST",
      headers,
      body: formData,
    });
    if (!res.ok) {
      throw new Error(`Upload recording failed: ${res.status}`);
    }
    const json = await res.json();
    return json.data;
  },

  listRecordings: async (page = 0, size = 20): Promise<PageResponse<ApiRecording>> => {
    return request<PageResponse<ApiRecording>>(`/recordings?page=${page}&size=${size}`);
  },

  getRecording: async (id: string): Promise<ApiRecording> => {
    return request<ApiRecording>(`/recordings/${id}`);
  },

  deleteRecording: async (id: string): Promise<void> => {
    return request<void>(`/recordings/${id}`, { method: "DELETE" });
  },
};

// 7. Friends & Contacts API
export interface ApiFriendRelation {
  friendshipId: string | null;
  user: ApiUser;
  relationStatus: "NONE" | "PENDING_SENT" | "PENDING_RECEIVED" | "ACCEPTED";
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiFriendsOverview {
  friends: ApiFriendRelation[];
  incomingRequests: ApiFriendRelation[];
  outgoingRequests: ApiFriendRelation[];
}

export const friendApi = {
  getOverview: async (): Promise<ApiFriendsOverview> => {
    return request<ApiFriendsOverview>("/friends");
  },

  searchDirectory: async (query?: string): Promise<ApiFriendRelation[]> => {
    const qs = query ? `?query=${encodeURIComponent(query)}` : "";
    return request<ApiFriendRelation[]>(`/friends/directory${qs}`);
  },

  sendRequest: async (payload: { targetUserId?: string; email?: string }): Promise<ApiFriendRelation> => {
    return request<ApiFriendRelation>("/friends/request", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  acceptRequest: async (friendshipId: string): Promise<ApiFriendRelation> => {
    return request<ApiFriendRelation>(`/friends/${friendshipId}/accept`, {
      method: "POST",
    });
  },

  removeOrDecline: async (friendshipId: string): Promise<void> => {
    return request<void>(`/friends/${friendshipId}`, {
      method: "DELETE",
    });
  },
};
