"use client";

import React, { useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardAnalyticsResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ThemesAndChannelsCardProps {
  topThemes: DashboardAnalyticsResponse["topThemes"];
  channelDonuts: DashboardAnalyticsResponse["channelDonuts"];
  emotionsBreakdown: DashboardAnalyticsResponse["emotionsBreakdown"];
  onSelectTopic?: (topic: string) => void;
}

export function ThemesAndChannelsCard({
  topThemes,
  channelDonuts,
  emotionsBreakdown,
  onSelectTopic,
}: ThemesAndChannelsCardProps) {
  const [tab, setTab] = useState<"themes" | "donuts" | "emotions">("themes");

  return (
    <div className="rounded-[20px] border border-[#EAECEF] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] flex flex-col justify-between">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-[15.5px] font-semibold text-[#111827] tracking-[-0.01em]">
            Themes & channel mix
          </h2>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5">
            Top topics, channel ratios & emotion signals
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-[#F8F9FB] p-0.5 self-start sm:self-auto">
          {(
            [
              { id: "themes", label: "Topics" },
              { id: "donuts", label: "Donuts" },
              { id: "emotions", label: "Emotions" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors cursor-pointer",
                tab === item.id
                  ? "bg-white text-[#111827] shadow-xs"
                  : "text-[#6B7280] hover:text-[#111827]"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "themes" && (
        <div className="mt-3 flex-1 flex flex-col justify-between">
          {/* Colored dot legend matching screenshot top-right */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-[#4B5563]">
            {topThemes.slice(0, 4).map((theme) => (
              <button
                key={theme.topic}
                type="button"
                onClick={() => onSelectTopic?.(theme.topic)}
                className="inline-flex items-center gap-1.5 hover:text-[#111827] transition-colors cursor-pointer"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: theme.color }}
                />
                <span>{theme.topic}</span>
              </button>
            ))}
          </div>

          <div className="mt-3 h-[215px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topThemes}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 6, bottom: 2 }}
              >
                <XAxis
                  type="number"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#9CA3AF", fontSize: 11 }}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="topic"
                  width={118}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#374151", fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: "#F8F9FB" }}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#EAECEF",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                  formatter={(value) => [`${value} mentions`, "Volume"]}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={16}>
                  {topThemes.map((entry) => (
                    <Cell key={entry.topic} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {tab === "donuts" && (
        <div className="mt-4 grid grid-cols-2 gap-3 flex-1">
          {channelDonuts.map((ch) => {
            const pieData = [
              { name: "Positive", value: ch.positivePct, color: "#32A86D" },
              { name: "Neutral", value: ch.neutralPct, color: "#388DC5" },
              { name: "Negative", value: ch.negativePct, color: "#EE5336" },
            ].filter((d) => d.value > 0);

            const fallbackData =
              pieData.length > 0
                ? pieData
                : [{ name: "Empty", value: 1, color: "#E5E7EB" }];

            return (
              <div
                key={ch.source}
                className="rounded-xl border border-[#ECEEF2] bg-[#FCFCFD] p-3 flex items-center gap-3"
              >
                <div className="w-[62px] h-[62px] shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={fallbackData}
                        dataKey="value"
                        innerRadius={19}
                        outerRadius={28}
                        paddingAngle={2}
                        stroke="none"
                      >
                        {fallbackData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[#111827] truncate">
                    {ch.label}
                  </div>
                  <div className="text-[11px] text-[#6B7280]">
                    {ch.total} analyzed
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-[#15803D] tabular-nums">
                    {ch.positivePct}% pos · {ch.negativePct}% neg
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === "emotions" && (
        <div className="mt-4 space-y-2.5 flex-1 flex flex-col justify-center">
          {emotionsBreakdown.slice(0, 6).map((em) => (
            <div key={em.emotion} className="space-y-1">
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="font-medium text-[#1F2937]">{em.emotion}</span>
                <span className="text-[#6B7280] tabular-nums">
                  {em.count} ({em.pct}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#F1F3F5] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#388DC5] transition-all duration-300"
                  style={{ width: `${Math.max(em.pct, 4)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
