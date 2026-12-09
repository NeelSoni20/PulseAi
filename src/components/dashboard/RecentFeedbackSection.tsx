"use client";

import React from "react";
import Link from "next/link";
import { ChevronDown, ArrowUpRight } from "lucide-react";
import type { FeedbackDTO, Sentiment } from "@/lib/types";
import { CustomerAvatar } from "@/components/layout/CustomerAvatar";

interface RecentFeedbackSectionProps {
  items: FeedbackDTO[];
  selectedSource: string;
  selectedSentiment: Sentiment | "ALL";
  onSourceChange: (value: string) => void;
  onSentimentChange: (value: Sentiment | "ALL") => void;
  onSelectFeedback: (item: FeedbackDTO) => void;
}

const SOURCE_OPTIONS = [
  "All sources",
  "Intercom",
  "Trustpilot",
  "X (Twitter)",
  "App Store",
  "Survey",
  "Email",
];

export function RecentFeedbackSection({
  items,
  selectedSource,
  selectedSentiment,
  onSourceChange,
  onSentimentChange,
  onSelectFeedback,
}: RecentFeedbackSectionProps) {
  return (
    <section className="rounded-[20px] border border-[#EAECEF] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
      {/* Header matching screenshot */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-[15.5px] font-semibold text-[#111827] tracking-[-0.01em]">
            Recent feedback
          </h2>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5">
            Real customer voices from all sources
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Source Filter Pill */}
          <div className="relative">
            <select
              aria-label="Filter recent feedback by source"
              value={selectedSource === "ALL" ? "All sources" : selectedSource}
              onChange={(e) =>
                onSourceChange(
                  e.target.value === "All sources" ? "ALL" : e.target.value
                )
              }
              className="appearance-none rounded-lg border border-[#E5E7EB] bg-white pl-3 pr-8 py-1.5 text-[13px] font-medium text-[#374151] hover:border-[#D1D5DB] focus:outline-none focus:ring-2 focus:ring-[#111827]/10 cursor-pointer"
            >
              {SOURCE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#6B7280] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>

          {/* Sentiment Filter Pill */}
          <div className="relative">
            <select
              aria-label="Filter recent feedback by sentiment"
              value={selectedSentiment}
              onChange={(e) =>
                onSentimentChange(e.target.value as Sentiment | "ALL")
              }
              className="appearance-none rounded-lg border border-[#E5E7EB] bg-white pl-3 pr-8 py-1.5 text-[13px] font-medium text-[#374151] hover:border-[#D1D5DB] focus:outline-none focus:ring-2 focus:ring-[#111827]/10 cursor-pointer"
            >
              <option value="ALL">All sentiment</option>
              <option value="POSITIVE">Positive</option>
              <option value="NEUTRAL">Neutral</option>
              <option value="NEGATIVE">Negative</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#6B7280] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>
      </div>

      {/* Nested Table Container matching reference screenshot */}
      <div className="mt-4 rounded-2xl border border-[#ECEEF2] bg-white p-3">
        <div className="rounded-xl border border-[#EAECEF] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F8FA] border-b border-[#EAECEF] divide-x divide-[#ECEEF2]">
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280] w-[220px]">
                    Customer Name
                  </th>
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280] w-[150px]">
                    Source
                  </th>
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280] w-[190px]">
                    Feedback
                  </th>
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280]">
                    Messages
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F1F4]">
                {items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-10 px-4 text-center text-[13px] text-[#6B7280]"
                    >
                      No feedback entries match the current source or sentiment filter.
                    </td>
                  </tr>
                ) : (
                  items.slice(0, 6).map((row) => {
                    const primaryTopic =
                      row.analysis?.topics?.[0] ??
                      (row.status === "FAILED"
                        ? "Analysis failed"
                        : row.status === "PENDING"
                          ? "Pending AI"
                          : "General");
                    const dotColor =
                      row.analysis?.sentiment === "POSITIVE"
                        ? "bg-[#32A86D]"
                        : row.analysis?.sentiment === "NEGATIVE"
                          ? "bg-[#EE5336]"
                          : row.analysis?.sentiment === "NEUTRAL"
                            ? "bg-[#388DC5]"
                            : "bg-[#9CA3AF]";

                    return (
                      <tr
                        key={row.id}
                        onClick={() => onSelectFeedback(row)}
                        className="divide-x divide-[#F0F1F4] hover:bg-[#FAFBFD] transition-colors cursor-pointer group"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <CustomerAvatar name={row.customerName} />
                            <span className="text-[13.5px] font-medium text-[#111827] truncate">
                              {row.customerName}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[13.5px] text-[#1F2937]">
                          {row.channelName}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="inline-flex items-center gap-2 text-[13.5px] text-[#1F2937]">
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`}
                            />
                            <span>{primaryTopic}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-[13.5px] text-[#374151] line-clamp-1">
                              {row.sanitizedText}
                            </span>
                            <span className="text-[11.5px] font-medium text-[#6B7280] opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                              Inspect →
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between px-1">
          <span className="text-[12px] text-[#6B7280]">
            Click any row to compare raw message vs. PII-sanitized AI payload
          </span>
          <Link
            href="/explorer"
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#111827] hover:underline"
          >
            View all in Explorer
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
