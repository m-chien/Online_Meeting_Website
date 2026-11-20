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

