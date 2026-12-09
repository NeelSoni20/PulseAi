import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ChannelName, FeedbackSource } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function inferSourceFromChannel(channelName: string): FeedbackSource {
  const normalized = channelName.toLowerCase().trim();
  if (normalized.includes("intercom") || normalized.includes("chat")) {
    return "CHAT";
  }
  if (
    normalized.includes("twitter") ||
    normalized === "x" ||
    normalized.includes("x (") ||
    normalized.includes("app store") ||
    normalized.includes("social")
  ) {
    return "SOCIAL";
  }
  if (normalized.includes("email") || normalized.includes("mail")) {
    return "EMAIL";
  }
  return "SURVEY";
}

export function normalizeChannelName(
  channelName?: string | null,
  source?: FeedbackSource
): ChannelName {
  const raw = (channelName ?? "").toLowerCase().trim();
  if (raw.includes("intercom")) return "Intercom";
  if (raw.includes("trustpilot")) return "Trustpilot";
  if (raw.includes("twitter") || raw === "x" || raw.startsWith("x ")) {
    return "X (Twitter)";
  }
  if (raw.includes("app store") || raw.includes("appstore")) return "App Store";
  if (raw.includes("email")) return "Email";
  if (raw.includes("survey")) return "Survey";

  switch (source) {
    case "CHAT":
      return "Intercom";
    case "SOCIAL":
      return "X (Twitter)";
    case "EMAIL":
      return "Email";
    case "SURVEY":
    default:
      return "Survey";
  }
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export const SENTIMENT_COLORS = {
  POSITIVE: "#32A86D",
  NEUTRAL: "#388DC5",
  NEGATIVE: "#EE5336",
} as const;

export const THEME_DOT_COLORS = [
  "#3B82F6", // App crash / primary blue
  "#F59E0B", // Billing error / amber
  "#14B8A6", // Support wait time / teal
  "#8B5CF6", // Dashboard design / violet
  "#EF4444", // Delivery speed / coral
  "#10B981", // Onboarding / emerald
] as const;

export function getSourceLabel(source: FeedbackSource): string {
  switch (source) {
    case "EMAIL":
      return "Email";
    case "CHAT":
      return "Chat";
    case "SOCIAL":
      return "Social Media";
    case "SURVEY":
      return "Survey";
  }
}
