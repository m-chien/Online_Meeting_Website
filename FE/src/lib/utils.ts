import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function getInitials(name: string): string {
  if (!name) return "MS";
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function normalizeRoomCode(input: string): string {
  let code = input.trim();
  if (!code) return "";
  if (code.includes("/")) {
    const parts = code.replace(/\/+$/, "").split("/");
    code = parts[parts.length - 1] || code;
  }
  code = code.split(/[?#]/)[0].trim();
  code = code.replace(/^chuy[eếêềệểễ]n\s+/i, "").trim();
  return code.toLowerCase();
}

export function getTodayDateInputValue(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDefaultScheduleSlot(): { date: string; startTime: string; endTime: string } {
  const now = new Date();
  const start = new Date(now.getTime() + 30 * 60 * 1000);
  const mins = start.getMinutes();
  const roundedMins = Math.ceil(mins / 15) * 15;
  start.setMinutes(roundedMins, 0, 0);
  const end = new Date(start.getTime() + 60 * 60 * 1000);

  const fmtDate = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  const fmtTime = (dt: Date) =>
    `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;

  return {
    date: fmtDate(start),
    startTime: fmtTime(start),
    endTime: fmtTime(end),
  };
}

export function validateScheduleSlot(
  dateStr: string,
  startStr: string,
  endStr: string,
  isVietnamese: boolean
): { valid: true; start: Date; end: Date; durationLabel: string } | { valid: false; message: string } {
  if (!dateStr || !startStr || !endStr) {
    return {
      valid: false,
      message: isVietnamese
        ? "Vui lòng chọn đầy đủ ngày, giờ bắt đầu và giờ kết thúc."
        : "Please select date, start time, and end time.",
    };
  }

  const todayStr = getTodayDateInputValue();
  if (dateStr < todayStr) {
    return {
      valid: false,
      message: isVietnamese
        ? "Ngày đặt lịch phải từ ngày hôm nay trở đi."
        : "Meeting date must be today or later.",
    };
  }

  const start = new Date(`${dateStr}T${startStr}:00`);
  const end = new Date(`${dateStr}T${endStr}:00`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return {
      valid: false,
      message: isVietnamese ? "Ngày hoặc giờ không hợp lệ." : "Invalid date or time format.",
    };
  }

  if (dateStr === todayStr && start.getTime() < Date.now() - 60_000) {
    return {
      valid: false,
      message: isVietnamese
        ? "Thời gian bắt đầu không được ở trong quá khứ."
        : "Start time cannot be in the past.",
    };
  }

  if (end.getTime() <= start.getTime()) {
    return {
      valid: false,
      message: isVietnamese
        ? "Thời gian kết thúc phải lớn hơn thời gian bắt đầu."
        : "End time must be after start time.",
    };
  }

  const diffMins = Math.round((end.getTime() - start.getTime()) / 60_000);
  const hours = Math.floor(diffMins / 60);
  const remMins = diffMins % 60;
  let durationLabel = "";
  if (hours > 0 && remMins > 0) {
    durationLabel = isVietnamese ? `${hours} giờ ${remMins} phút` : `${hours}h ${remMins}m`;
  } else if (hours > 0) {
    durationLabel = isVietnamese ? `${hours} giờ` : `${hours}h`;
  } else {
    durationLabel = isVietnamese ? `${diffMins} phút` : `${diffMins}m`;
  }

  return { valid: true, start, end, durationLabel };
}

