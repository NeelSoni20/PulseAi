"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import type { FeedbackDTO } from "@/lib/types";
import { formatShortDate } from "@/lib/utils";
import { ChannelIcon } from "@/components/layout/ChannelIcon";
import { CustomerAvatar } from "@/components/layout/CustomerAvatar";
import {
  EmotionTagPill,
  SentimentPill,
  StatusPill,
} from "@/components/shared/SentimentBadge";

interface FeedbackDrawerProps {
  item: FeedbackDTO | null;
  onClose: () => void;
  onUpdated?: (updated: FeedbackDTO) => void;
}

export function FeedbackDrawer({
  item,
  onClose,
  onUpdated,
}: FeedbackDrawerProps) {
  const [retrying, setRetrying] = useState(false);
  const [copiedReply, setCopiedReply] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!item) return null;

  const hasRedactions = item.rawText !== item.sanitizedText;

  async function handleRetry() {
    if (!item) return;
    setRetrying(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/feedback/${item.id}/retry`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Retry failed");
      }
      if (data.item && onUpdated) {
        onUpdated(data.item);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Retry failed");
    } finally {
      setRetrying(false);
    }
  }

  async function handleCopyReply() {
    if (!item?.analysis?.suggestedReply) return;
    try {
      await navigator.clipboard.writeText(item.analysis.suggestedReply);
      setCopiedReply(true);
      setTimeout(() => setCopiedReply(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/25 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <aside className="relative z-10 w-full max-w-2xl bg-white h-full shadow-2xl border-l border-[#EAECEF] flex flex-col overflow-hidden">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#EAECEF] flex items-center justify-between bg-[#FCFCFD]">
          <div className="flex items-center gap-3 min-w-0">
            <CustomerAvatar name={item.customerName} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[15px] font-semibold text-[#111827] truncate">
                  {item.customerName}
                </h2>
                <StatusPill status={item.status} />
                {item.analysis && (
                  <SentimentPill sentiment={item.analysis.sentiment} />
                )}
              </div>
              <div className="flex items-center gap-2 text-[12px] text-[#6B7280] mt-0.5">
                <ChannelIcon channelName={item.channelName} size="sm" />
                <span>{item.channelName}</span>
                <span>•</span>
                <span>{item.productTag || "General"}</span>
                <span>•</span>
                <span>{formatShortDate(item.submittedAt)}</span>
                {typeof item.rating === "number" && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-0.5 text-[#D97706] font-medium">
                      <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                      {item.rating}/5
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors"
            aria-label="Close inspection drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {item.status === "FAILED" && (
            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-[#DC2626] mt-0.5 shrink-0" />
                <div>
                  <p className="text-[13px] font-semibold text-[#991B1B]">
                    AI Analysis Failed
                  </p>
                  <p className="text-[12.5px] text-[#B91C1C] mt-0.5">
                    {item.errorMessage ||
                      "Temporary LLM API error. Retry to process sanitized text."}
                  </p>
                </div>
              </div>
              <button
                onClick={handleRetry}
                disabled={retrying}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-[12.5px] font-medium hover:bg-[#B91C1C] disabled:opacity-60 shrink-0 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${retrying ? "animate-spin" : ""}`}
                />
                {retrying ? "Retrying..." : "Retry Analysis"}
              </button>
            </div>
          )}

          {errorMsg && (
            <p className="text-[12.5px] text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}

          {/* Side-by-side Source of Truth vs PII Sanitized Text */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="rounded-xl border border-[#EAECEF] bg-white p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  Original Message (Source of Truth)
                </span>
              </div>
              <p className="text-[13px] leading-relaxed text-[#1F2937] whitespace-pre-wrap">
                {item.rawText}
              </p>
            </div>

            <div className="rounded-xl border border-[#DDE7F3] bg-[#F8FAFD] p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  PII-Sanitized (Sent to AI)
                </span>
                {hasRedactions ? (
                  <span className="text-[10.5px] font-medium px-2 py-0.5 rounded-full bg-[#DBEAFE] text-[#1E40AF]">
                    PII Masked
                  </span>
                ) : (
                  <span className="text-[10.5px] font-medium px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#15803D]">
                    Clean
                  </span>
                )}
              </div>
              <p className="text-[13px] leading-relaxed text-[#1F2937] whitespace-pre-wrap">
                {item.sanitizedText}
              </p>
            </div>
          </div>

          {/* AI Structured Extraction */}
          {item.analysis ? (
            <div className="rounded-xl border border-[#EAECEF] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#2563EB]" />
                  <h3 className="text-[13.5px] font-semibold text-[#111827]">
                    Structured AI Classification
                  </h3>
                </div>
                <button
                  onClick={handleRetry}
                  disabled={retrying}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E5E7EB] text-[12px] font-medium text-[#374151] hover:bg-[#F9FAFB] disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${retrying ? "animate-spin" : ""}`}
                  />
                  Re-analyze
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg bg-[#F9FAFB] border border-[#ECEEF2] p-3">
                  <div className="text-[11px] text-[#6B7280] font-medium">
                    Sentiment
                  </div>
                  <div className="mt-1.5">
                    <SentimentPill sentiment={item.analysis.sentiment} />
                  </div>
                </div>
                <div className="rounded-lg bg-[#F9FAFB] border border-[#ECEEF2] p-3">
                  <div className="text-[11px] text-[#6B7280] font-medium">
                    Primary Emotion
                  </div>
                  <div className="mt-1.5">
                    <EmotionTagPill emotion={item.analysis.primaryEmotion} />
                  </div>
                </div>
                <div className="rounded-lg bg-[#F9FAFB] border border-[#ECEEF2] p-3">
                  <div className="text-[11px] text-[#6B7280] font-medium">
                    Confidence
                  </div>
                  <div className="mt-1.5 text-[14px] font-semibold text-[#111827]">
                    {item.analysis.confidence
                      ? `${Math.round(item.analysis.confidence * 100)}%`
                      : "—"}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[11.5px] font-medium text-[#6B7280] mb-1.5">
                  Extracted Topics
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {item.analysis.topics.map((topic) => (
                    <span
                      key={topic}
                      className="px-2.5 py-1 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] text-[12px] font-medium text-[#1F2937]"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>

              {item.analysis.complaintSummary && (
                <div className="rounded-lg bg-[#FEF2F2]/60 border border-[#FECACA]/70 p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#B91C1C]">
                    Complaint Summary
                  </div>
                  <p className="text-[13px] text-[#7F1D1D] mt-1">
                    {item.analysis.complaintSummary}
                  </p>
                </div>
              )}

              {item.analysis.positiveHighlight && (
                <div className="rounded-lg bg-[#ECFDF5]/60 border border-[#BBF7D0]/80 p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#15803D]">
                    Positive Highlight
                  </div>
                  <p className="text-[13px] text-[#14532D] mt-1">
                    {item.analysis.positiveHighlight}
                  </p>
                </div>
              )}

              {item.analysis.suggestedReply && (
                <div className="rounded-xl border border-[#EAECEF] bg-[#FCFCFD] p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[12px] font-semibold text-[#111827]">
                      AI Suggested Reply Draft
                    </span>
                    <button
                      onClick={handleCopyReply}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E5E7EB] bg-white text-[11.5px] font-medium text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
                    >
                      {copiedReply ? (
                        <>
                          <Check className="w-3 h-3 text-[#16A34A]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Copy Draft
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-[13px] leading-relaxed text-[#374151]">
                    {item.analysis.suggestedReply}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-6 text-center">
              <p className="text-[13.5px] font-medium text-[#374151]">
                This entry is queued for structured AI analysis.
              </p>
              <button
                onClick={handleRetry}
                disabled={retrying}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] text-white text-[13px] font-medium hover:bg-[#1F2937] disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${retrying ? "animate-spin" : ""}`}
                />
                {retrying ? "Analyzing..." : "Run AI Analysis Now"}
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
