import { ApiMeeting } from "@/lib/api";
import { Meeting } from "@/types";

export interface StationMeeting extends Meeting {
  scheduledTimestamp: number;
  scheduledEndTimestamp?: number;
  departureHHMM: string;
  endHHMM?: string;
  participantCount?: number;
}

function toHHMM(date: Date): string {
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

function buildTodayTimestamp(offsetMinutesFromNow: number, baseMs?: number): number {
  const anchor = typeof baseMs === "number" ? baseMs : Date.parse("2026-11-19T10:00:00+07:00");
  return anchor + offsetMinutesFromNow * 60 * 1000;
}

function sanitizeDescription(desc: string | undefined, title: string, isVietnamese: boolean): string {
  if (!desc || /mongodb|video conference session hosted/i.test(desc)) {
    return isVietnamese
      ? `Phòng họp "${title}" kết nối trực tiếp, âm thanh rõ và ghi chú gọn gàng.`
      : `Live online meeting room for "${title}".`;
  }
  return desc;
}

function sanitizeHostName(name: string | undefined, index: number): string {
  if (!name || name === "Alex Rivera") {
    const names = ["Minh Anh", "Hoàng Nam", "Lan Phương", "Quốc Bảo"];
    return names[index % names.length];
  }
  return name;
}

export function mapApiMeetingToStation(
  m: ApiMeeting,
  index: number,
  isVietnamese: boolean
): StationMeeting {
  let status: "upcoming" | "in_progress" | "completed" = "upcoming";
  if (m.status === "LIVE") status = "in_progress";
  else if (m.status === "ENDED" || m.status === "CANCELLED") status = "completed";

  const fallbackOffset =
    status === "in_progress" ? -12 : status === "upcoming" ? 18 + index * 35 : -140 - index * 45;
  const rawDate = m.startedAt || m.scheduledStartAt;
  const parsedDate = rawDate ? new Date(rawDate) : new Date(buildTodayTimestamp(fallbackOffset));
  const validDate = Number.isNaN(parsedDate.getTime())
    ? new Date(buildTodayTimestamp(fallbackOffset))
    : parsedDate;

  const endDate = m.scheduledEndAt ? new Date(m.scheduledEndAt) : null;
  const validEndDate = endDate && !Number.isNaN(endDate.getTime()) ? endDate : null;

  const hostName = sanitizeHostName(m.host?.fullName, index);
  const realCount = typeof m.participantCount === "number" && m.participantCount > 0 ? m.participantCount : 1;
  const participantsList = [
    {
      id: m.host?.id || "p-host",
      name: hostName,
      email: m.host?.email || "",
      avatar: m.host?.avatarUrl,
      role: "Host" as const,
      isMuted: false,
      isCameraOff: false,
    },
  ];

  return {
    id: m.id,
    roomId: m.meetingCode,
    title: m.title,
    description: sanitizeDescription(m.description, m.title, isVietnamese),
    status,
    startTime: toHHMM(validDate),
    departureHHMM: toHHMM(validDate),
    endHHMM: validEndDate ? toHHMM(validEndDate) : undefined,
    scheduledTimestamp: validDate.getTime(),
    scheduledEndTimestamp: validEndDate ? validEndDate.getTime() : undefined,
    participantCount: realCount,
    duration: m.meetingType === "INSTANT" ? (isVietnamese ? "Trực tiếp" : "Live") : "45 phút",
    meetingLink: `/meeting/${m.meetingCode}`,
    host: {
      name: hostName,
      email: m.host?.email || "",
      avatar: m.host?.avatarUrl,
    },
    participants: participantsList,
    type: m.meetingType === "INSTANT" ? "daily" : "review",
  } as StationMeeting;
}

/**
 * Natural Vietnamese station seed list used only when database returns zero rows or is offline.
 */
export function getStationFallbackMeetings(
  isVietnamese: boolean,
  baseMs?: number
): StationMeeting[] {
  const tLive = new Date(buildTodayTimestamp(-14, baseMs));
  const tNext1 = new Date(buildTodayTimestamp(14, baseMs));
  const tNext2 = new Date(buildTodayTimestamp(75, baseMs));
  const tNext3 = new Date(buildTodayTimestamp(155, baseMs));
  const tDone1 = new Date(buildTodayTimestamp(-135, baseMs));
  const tDone2 = new Date(buildTodayTimestamp(-225, baseMs));

  return [
    {
      id: "st-live-1",
      roomId: "MSP-26B",
      title: isVietnamese ? "Họp kế hoạch quý 4" : "Q4 Planning Dispatch",
      description: isVietnamese
        ? "Chốt mục tiêu sản phẩm, phân bổ nguồn lực và mốc bàn giao tháng cuối năm."
        : "Finalize Q4 product milestones and engineering allocation.",
      status: "in_progress",
      startTime: toHHMM(tLive),
      departureHHMM: toHHMM(tLive),
      scheduledTimestamp: tLive.getTime(),
      duration: isVietnamese ? "Đang chạy" : "Live",
      meetingLink: "/meeting/MSP-26B",
      host: { name: "Minh Anh", email: "" },
      participants: [
        { id: "p1", name: "Minh Anh", email: "", role: "Host", isMuted: false, isCameraOff: false },
        { id: "p2", name: "Hoàng Nam", email: "", role: "Participant", isMuted: false, isCameraOff: false },
        { id: "p3", name: "Lan Phương", email: "", role: "Participant", isMuted: true, isCameraOff: false },
        { id: "p4", name: "Quốc Bảo", email: "", role: "Participant", isMuted: false, isCameraOff: true },
      ],
    },
    {
      id: "st-up-1",
      roomId: "MSP-41K",
      title: isVietnamese ? "Demo khách hàng" : "Client Walkthrough",
      description: isVietnamese
        ? "Trình bày bản thử nghiệm giao diện mới và ghi nhận phản hồi triển khai."
        : "Live product walkthrough and client feedback review.",
      status: "upcoming",
      startTime: toHHMM(tNext1),
      departureHHMM: toHHMM(tNext1),
      scheduledTimestamp: tNext1.getTime(),
      duration: "45 phút",
      meetingLink: "/meeting/MSP-41K",
      host: { name: "Hoàng Nam", email: "" },
      participants: [
        { id: "p5", name: "Hoàng Nam", email: "", role: "Host", isMuted: false, isCameraOff: false },
        { id: "p6", name: "Thảo Vy", email: "", role: "Participant", isMuted: false, isCameraOff: false },
      ],
    },
    {
      id: "st-up-2",
      roomId: "MSP-78T",
      title: isVietnamese ? "Rà soát thiết kế" : "Design Critique",
      description: isVietnamese
        ? "Kiểm tra lại hệ thống chữ tiếng Việt, khoảng thở và luồng vào phòng trên di động."
        : "Review Vietnamese typography scale and mobile join flow.",
      status: "upcoming",
      startTime: toHHMM(tNext2),
      departureHHMM: toHHMM(tNext2),
      scheduledTimestamp: tNext2.getTime(),
      duration: "30 phút",
      meetingLink: "/meeting/MSP-78T",
      host: { name: "Lan Phương", email: "" },
      participants: [
        { id: "p7", name: "Lan Phương", email: "", role: "Host", isMuted: false, isCameraOff: false },
        { id: "p8", name: "Minh Anh", email: "", role: "Participant", isMuted: true, isCameraOff: false },
        { id: "p9", name: "Đức Huy", email: "", role: "Participant", isMuted: false, isCameraOff: false },
      ],
    },
    {
      id: "st-up-3",
      roomId: "MSP-92R",
      title: isVietnamese ? "Đồng bộ vận hành chiều" : "Afternoon Ops Sync",
      description: isVietnamese
        ? "Điểm lại các đầu việc hạ tầng và lịch trực hỗ trợ khách hàng."
        : "Quick check-in on infrastructure and evening coverage.",
      status: "upcoming",
      startTime: toHHMM(tNext3),
      departureHHMM: toHHMM(tNext3),
      scheduledTimestamp: tNext3.getTime(),
      duration: "25 phút",
      meetingLink: "/meeting/MSP-92R",
      host: { name: "Quốc Bảo", email: "" },
      participants: [
        { id: "p10", name: "Quốc Bảo", email: "", role: "Host", isMuted: false, isCameraOff: false },
      ],
    },
    {
      id: "st-done-1",
      roomId: "MSP-14M",
      title: isVietnamese ? "Giao ban sáng đầu tuần" : "Morning Standup",
      description: isVietnamese
        ? "Tổng hợp tiến độ nhanh 15 phút trước khi bắt đầu phiên làm việc."
        : "15-minute morning check-in before deep work block.",
      status: "completed",
      startTime: toHHMM(tDone1),
      departureHHMM: toHHMM(tDone1),
      scheduledTimestamp: tDone1.getTime(),
      duration: "15 phút",
      meetingLink: "/meeting/MSP-14M",
      host: { name: "Minh Anh", email: "" },
      participants: [
        { id: "p11", name: "Minh Anh", email: "", role: "Host", isMuted: false, isCameraOff: false },
        { id: "p12", name: "Lan Phương", email: "", role: "Participant", isMuted: false, isCameraOff: false },
        { id: "p13", name: "Hoàng Nam", email: "", role: "Participant", isMuted: false, isCameraOff: false },
      ],
    },
    {
      id: "st-done-2",
      roomId: "MSP-09A",
      title: isVietnamese ? "Phỏng vấn ứng viên Frontend" : "Frontend Candidate Chat",
      description: isVietnamese
        ? "Trao đổi kỹ thuật về hiệu năng trình duyệt và trải nghiệm người dùng."
        : "Technical conversation on browser rendering and UX.",
      status: "completed",
      startTime: toHHMM(tDone2),
      departureHHMM: toHHMM(tDone2),
      scheduledTimestamp: tDone2.getTime(),
      duration: "50 phút",
      meetingLink: "/meeting/MSP-09A",
      host: { name: "Đức Huy", email: "" },
      participants: [
        { id: "p14", name: "Đức Huy", email: "", role: "Host", isMuted: false, isCameraOff: false },
        { id: "p15", name: "Minh Anh", email: "", role: "Participant", isMuted: false, isCameraOff: false },
      ],
    },
  ];
}
