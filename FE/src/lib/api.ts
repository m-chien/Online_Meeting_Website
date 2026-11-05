/**
 * MeetSpace API Client Layer
 * Connects Next.js Frontend directly to Spring Boot + MongoDB Backend (http://localhost:8080/api/v1)
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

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

export interface ApiUser {
  id: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
  accountRole: string;
  createdAt?: string;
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

export interface ApiChatMessage {
  id: string;
  meetingId: string;
  sender?: {
    participantId: string;
    displayName: string;
    avatarUrl?: string;
  };
  content: string;
  messageType: "TEXT" | "SYSTEM" | "ACTION";
  sentAt: string;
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

export async function ensureDemoToken(): Promise<string> {
  const existing = getStoredToken();
  if (existing) return existing;
  try {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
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

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  let token = getStoredToken();

  // If no token and not an auth call, attempt seamless demo login
  if (!token && !endpoint.startsWith("/auth")) {
    token = await ensureDemoToken();
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: "include", // Include HttpOnly refresh cookies
  });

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

  getMe: async (): Promise<ApiUser> => {
    return request<ApiUser>("/users/me");
  },

  logout: async () => {
    try {
      await request("/auth/logout", { method: "POST" });
    } finally {
      clearStoredToken();
    }
  },
};

// 2. Meeting API
export const meetingApi = {
  getMeetings: async (params?: { status?: string; search?: string; page?: number; size?: number }): Promise<PageResponse<ApiMeeting>> => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.append("status", params.status);
    if (params?.search) searchParams.append("search", params.search);
    if (params?.page !== undefined) searchParams.append("page", params.page.toString());
    if (params?.size !== undefined) searchParams.append("size", params.size.toString());

    const qs = searchParams.toString() ? `?${searchParams.toString()}` : "";
    return request<PageResponse<ApiMeeting>>(`/meetings${qs}`);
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
    return request<ApiChatMessage>(`/meetings/${meetingId}/messages?participantId=${participantId}`, {
      method: "POST",
      body: JSON.stringify({ content, messageType }),
    });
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

  updateProfile: async (data: { fullName?: string; avatarUrl?: string }): Promise<ApiUser> => {
    return request<ApiUser>("/users/me", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },
};
