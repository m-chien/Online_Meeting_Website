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
  category?: string;
  recordingUrl?: string;
}

export interface ChatAttachment {
  id?: string;
  name: string;
  size: string;
  type: string;
  url?: string;
  isImage?: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  content: string;
  timestamp: string;
  isCurrentUser: boolean;
  attachment?: ChatAttachment;
  reactions?: {
    type: string;
    count: number;
    userReacted?: boolean;
  }[];
}

export interface PollOptionItem {
  id: string;
  text: string;
  votes: number;
  voterIds: string[];
}

export interface PollItem {
  id: string;
  meetingId: string;
  question: string;
  allowMultiple: boolean;
  closed: boolean;
  createdById: string;
  createdByName: string;
  createdAt: string;
  closedAt?: string | null;
  totalVotes: number;
  totalVoters: number;
  options: PollOptionItem[];
}

export interface PollEventMessage {
  type: "CREATED" | "UPDATED" | "CLOSED";
  poll: PollItem;
}

export type WhiteboardTool =
  | "pen"
  | "highlighter"
  | "line"
  | "arrow"
  | "rect"
  | "ellipse"
  | "note"
  | "eraser";

export interface WhiteboardPoint {
  x: number;
  y: number;
}

export interface WhiteboardElement {
  id: string;
  type: WhiteboardTool;
  color: string;
  strokeWidth: number;
  points?: WhiteboardPoint[];
  x?: number;
  y?: number;
  x2?: number;
  y2?: number;
  text?: string;
  authorId: string;
  authorName: string;
  createdAt: number;
}

export interface WhiteboardEventMessage {
  type: "ADD" | "UNDO" | "CLEAR";
  element?: WhiteboardElement;
  elementId?: string;
  senderId: string;
  senderName: string;
  timestamp?: number;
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
