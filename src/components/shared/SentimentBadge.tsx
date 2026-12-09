import React from "react";
import type { AnalysisStatus, Sentiment } from "@/lib/types";

export function SentimentPill({ sentiment }: { sentiment: Sentiment }) {
  const styles: Record<Sentiment, string> = {
    POSITIVE:
      "bg-[#ECFDF5] text-[#15803D] border-[#BBF7D0]",
    NEUTRAL:
      "bg-[#EFF6FF] text-[#1D6FA5] border-[#BFDBFE]",
    NEGATIVE:
      "bg-[#FEF2F2] text-[#C83222] border-[#FECACA]",
  };

  const dot: Record<Sentiment, string> = {
    POSITIVE: "bg-[#32A86D]",
    NEUTRAL: "bg-[#388DC5]",
    NEGATIVE: "bg-[#EE5336]",
  };

  const label: Record<Sentiment, string> = {
    POSITIVE: "Positive",
    NEUTRAL: "Neutral",
    NEGATIVE: "Negative",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-medium border ${styles[sentiment]}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dot[sentiment]}`} />
      {label[sentiment]}
    </span>
  );
}

export function StatusPill({ status }: { status: AnalysisStatus }) {
  const styles: Record<AnalysisStatus, string> = {
    COMPLETED: "bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]",
    PENDING: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
    FAILED: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export function EmotionTagPill({ emotion }: { emotion: string }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11.5px] font-medium bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB]">
      {emotion}
    </span>
  );
}
