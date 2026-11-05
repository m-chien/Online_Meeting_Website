export type UserRole = "Host" | "Co-host" | "Participant";

export interface Participant {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: UserRole;
  isMuted: boolean;
  isCameraOff: boolean;
  isSpeaking?: boolean;
  isHandRaised?: boolean;
  isScreenSharing?: boolean;
}

export type MeetingStatus = "in_progress" | "upcoming" | "completed";

export interface Meeting {
  id: string;
  roomId: string;
  title: string;
  description?: string;
  host: {
    id?: string;
    name: string;
    email: string;
    avatar?: string;
  };
  startTime: string;
  endTime?: string;
  duration?: string;
  participants: Participant[];
  status: MeetingStatus;
  meetingLink?: string;
  passcode?: string;
  category?: "Engineering" | "Design" | "Product" | "Marketing" | "All-Hands";
  recordingUrl?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  content: string;
  timestamp: string;
  isCurrentUser: boolean;
  attachment?: {
    name: string;
    size: string;
    type: string;
  };
  reactions?: {
    type: string;
    count: number;
    userReacted?: boolean;
  }[];
}

export interface Recording {
  id: string;
  meetingId: string;
  title: string;
  hostName: string;
  date: string;
  duration: string;
  fileSize: string;
  thumbnail: string;
  views: number;
  downloadUrl?: string;
}

export interface Contact {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  avatar?: string;
  status: "online" | "in_meeting" | "offline";
  lastSeen?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  type: "meeting_invite" | "message" | "reminder" | "recording_ready";
}

