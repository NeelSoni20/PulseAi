"use client";

import React, { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyTrendPoint } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SentimentTrendChartProps {
  data: MonthlyTrendPoint[];
  activeMonth: string;
}

export function SentimentTrendChart({
  data,
  activeMonth: initialActiveMonth,
}: SentimentTrendChartProps) {
  const [metricMode, setMetricMode] = useState<"pct" | "count">("pct");
  const [focusedMonth, setFocusedMonth] = useState<string>(initialActiveMonth);

  return (
    <div className="rounded-[20px] border border-[#EAECEF] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] flex flex-col justify-between">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-[15.5px] font-semibold text-[#111827] tracking-[-0.01em]">
            Sentiment trend overview
          </h2>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5">
            Monthly positive, neutral & negative sentiment distribution
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-[#F8F9FB] p-0.5">
            <button
              type="button"
              onClick={() => setMetricMode("pct")}
              className={cn(
                "px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors cursor-pointer",
                metricMode === "pct"
                  ? "bg-white text-[#111827] shadow-xs"
                  : "text-[#6B7280] hover:text-[#111827]"
              )}
            >
              % Share
            </button>
            <button
              type="button"
              onClick={() => setMetricMode("count")}
              className={cn(
                "px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors cursor-pointer",
                metricMode === "count"
                  ? "bg-white text-[#111827] shadow-xs"
                  : "text-[#6B7280] hover:text-[#111827]"
              )}
            >
              Volume
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex items-center gap-4 text-[12px] text-[#4B5563]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#32A86D]" />
          Positive
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#388DC5]" />
          Neutral
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#EE5336]" />
          Negative
        </span>
      </div>

      {/* Chart */}
      <div className="mt-3 h-[215px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 8, right: 12, left: -18, bottom: 2 }}
            onMouseMove={(state) => {
              if (state?.activeLabel) {
                setFocusedMonth(String(state.activeLabel));
              }
            }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#F0F1F4"
            />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={({ x, y, payload }) => {
                const isBold = payload.value === focusedMonth;
                return (
                  <text
                    x={x}
                    y={Number(y) + 12}
                    textAnchor="middle"
                    fill={isBold ? "#111827" : "#9CA3AF"}
                    fontSize={11.5}
                    fontWeight={isBold ? 700 : 400}
                  >
                    {payload.value}
                  </text>
                );
              }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#9CA3AF", fontSize: 11 }}
              domain={metricMode === "pct" ? [0, 100] : [0, "auto"]}
              tickFormatter={(v) => (metricMode === "pct" ? `${v}%` : `${v}`)}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#FFFFFF",
                borderColor: "#EAECEF",
                borderRadius: "12px",
                fontSize: "12px",
                boxShadow: "0 4px 14px rgba(16, 24, 40, 0.08)",
              }}
              labelFormatter={(_label, payload) =>
                payload?.[0]?.payload?.fullMonth ?? ""
              }
              formatter={(value, name) => [
                metricMode === "pct" ? `${value}%` : `${value} entries`,
                String(name),
              ]}
            />
            <Line
              type="monotone"
              dataKey={metricMode === "pct" ? "positive" : "positiveCount"}
              name="Positive"
              stroke="#32A86D"
              strokeWidth={2.25}
              dot={false}
              activeDot={{ r: 4.5, strokeWidth: 0, fill: "#32A86D" }}
            />
            <Line
              type="monotone"
              dataKey={metricMode === "pct" ? "neutral" : "neutralCount"}
              name="Neutral"
              stroke="#388DC5"
              strokeWidth={2.25}
              dot={false}
              activeDot={{ r: 4.5, strokeWidth: 0, fill: "#388DC5" }}
            />
            <Line
              type="monotone"
              dataKey={metricMode === "pct" ? "negative" : "negativeCount"}
              name="Negative"
              stroke="#EE5336"
              strokeWidth={2.25}
              dot={false}
              activeDot={{ r: 4.5, strokeWidth: 0, fill: "#EE5336" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
