"use client";

import React from "react";
import type { SourcePerformanceItem } from "@/lib/types";
import { ChannelIcon } from "@/components/layout/ChannelIcon";
import { cn } from "@/lib/utils";

interface SourcePerformanceSectionProps {
  items: SourcePerformanceItem[];
  selectedChannel: string;
  onSelectChannel: (channel: string) => void;
}

export function SourcePerformanceSection({
  items,
  selectedChannel,
  onSelectChannel,
}: SourcePerformanceSectionProps) {
  return (
    <section className="rounded-[20px] border border-[#EAECEF] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-[15.5px] font-semibold text-[#111827] tracking-[-0.01em]">
            Source performance
          </h2>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5">
            Compare sentiment distribution across feedback channels
          </p>
        </div>
        {selectedChannel !== "ALL" && (
          <button
            onClick={() => onSelectChannel("ALL")}
            className="self-start sm:self-auto text-[12px] font-medium text-[#374151] px-2.5 py-1 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] hover:bg-[#F3F4F6] cursor-pointer"
          >
            Filtered: {selectedChannel} ×
          </button>
        )}
      </div>

      {/* Outer nested tray matching reference screenshot */}
      <div className="mt-4 rounded-2xl border border-[#ECEEF2] bg-[#FCFCFD] p-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {items.map((item) => {
            const isSelected =
              selectedChannel.toLowerCase() === item.channelName.toLowerCase();
            const isPositiveDelta = item.delta30d >= 0;
            const deltaText = `${isPositiveDelta ? "+" : ""}${item.delta30d}%`;

            // Ensure visual proportion handles empty channels gracefully
            const posWidth = item.total > 0 ? Math.max(item.positivePct, 4) : 34;
            const neuWidth = item.total > 0 ? Math.max(item.neutralPct, 4) : 33;
            const negWidth = item.total > 0 ? Math.max(item.negativePct, 4) : 33;

            return (
              <button
                key={item.channelName}
                type="button"
                onClick={() =>
                  onSelectChannel(isSelected ? "ALL" : item.channelName)
                }
                title={`${item.channelName}: ${item.positivePct}% Positive · ${item.neutralPct}% Neutral · ${item.negativePct}% Negative (${item.total} total)`}
                className={cn(
                  "group text-left rounded-xl border bg-white p-4 transition-all cursor-pointer",
                  isSelected
                    ? "border-[#111827] ring-1 ring-[#111827]/10 shadow-sm"
                    : "border-[#ECEEF2] hover:border-[#D0D5DD] hover:shadow-[0_2px_8px_rgba(16,24,40,0.04)]"
                )}
              >
                {/* Top Row: Icon tile + Delta */}
                <div className="flex items-center justify-between">
                  <ChannelIcon channelName={item.channelName} />
                  <span
                    className={cn(
                      "text-[13px] font-medium tabular-nums",
                      isPositiveDelta ? "text-[#16A34A]" : "text-[#DC2626]"
                    )}
                  >
                    {deltaText}
                  </span>
                </div>

                {/* Channel Name */}
                <div className="mt-3.5 text-[15px] font-semibold text-[#111827] tracking-[-0.01em]">
                  {item.channelName}
                </div>

                {/* Tri-color Segmented Sentiment Pill Bar */}
                <div className="mt-2.5 flex items-center gap-[3px] h-[7px] w-full">
                  <div
                    className="h-full rounded-[3px] bg-[#32A86D] transition-all duration-300"
                    style={{ width: `${posWidth}%` }}
                  />
                  <div
                    className="h-full rounded-[3px] bg-[#388DC5] transition-all duration-300"
                    style={{ width: `${neuWidth}%` }}
                  />
                  <div
                    className="h-full rounded-[3px] bg-[#EE5336] transition-all duration-300"
                    style={{ width: `${negWidth}%` }}
                  />
                </div>

                {/* Subtle exact percentages tooltip/readout on hover */}
                <div className="mt-1.5 flex items-center justify-between text-[10.5px] text-[#9CA3AF] opacity-0 group-hover:opacity-100 transition-opacity tabular-nums">
                  <span>{item.positivePct}% pos</span>
                  <span>{item.neutralPct}% neu</span>
                  <span>{item.negativePct}% neg</span>
                </div>

                {/* 30-day Trend Caption */}
                <p className="mt-1 text-[12px] leading-[1.45] text-[#6B7280]">
                  {item.trendCaption}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
