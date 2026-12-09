"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Download,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import {
  exportFeedbackToCsv,
  exportSummarySnapshotToPdf,
} from "@/lib/export-utils";
import type {
  DashboardAnalyticsResponse,
  FeedbackDTO,
  Sentiment,
} from "@/lib/types";
import { SentimentTrendChart } from "@/components/dashboard/SentimentTrendChart";
import { ThemesAndChannelsCard } from "@/components/dashboard/ThemesAndChannelsCard";
import { SourcePerformanceSection } from "@/components/dashboard/SourcePerformanceSection";
import { RecentFeedbackSection } from "@/components/dashboard/RecentFeedbackSection";
import { QuickAddModal } from "@/components/dashboard/QuickAddModal";
import { FeedbackDrawer } from "@/components/shared/FeedbackDrawer";

export function OverviewDashboard({
  initialData,
}: {
  initialData: DashboardAnalyticsResponse;
}) {
  const router = useRouter();
  const [data, setData] = useState<DashboardAnalyticsResponse>(initialData);
  const [search, setSearch] = useState("");
  const [range, setRange] = useState<"all" | "30d" | "90d" | "12m">("all");
  const [selectedChannel, setSelectedChannel] = useState<string>("ALL");
  const [selectedSentiment, setSelectedSentiment] = useState<Sentiment | "ALL">(
    "ALL"
  );
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [activeDrawerItem, setActiveDrawerItem] = useState<FeedbackDTO | null>(
    null
  );

  const fetchAnalytics = useCallback(
    async (opts?: {
      searchVal?: string;
      rangeVal?: "all" | "30d" | "90d" | "12m";
      channelVal?: string;
      sentimentVal?: Sentiment | "ALL";
    }) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        const s = opts?.searchVal ?? search;
        const r = opts?.rangeVal ?? range;
        const c = opts?.channelVal ?? selectedChannel;
        const sent = opts?.sentimentVal ?? selectedSentiment;

        if (s.trim()) params.set("search", s.trim());
        params.set("range", r);
        if (c !== "ALL") params.set("channelName", c);
        if (sent !== "ALL") params.set("sentiment", sent);

        const res = await fetch(`/api/analytics?${params.toString()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const json = (await res.json()) as DashboardAnalyticsResponse;
          setData(json);
        }
      } finally {
        setLoading(false);
      }
    },
    [search, range, selectedChannel, selectedSentiment]
  );

  const isFirstSearch = useRef(true);

  // Debounced search refresh (skip initial SSR mount)
  useEffect(() => {
    if (isFirstSearch.current) {
      isFirstSearch.current = false;
      return;
    }
    const timer = setTimeout(() => {
      fetchAnalytics({ searchVal: search });
    }, 240);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function handleRangeChange(newRange: "all" | "30d" | "90d" | "12m") {
    setRange(newRange);
    fetchAnalytics({ rangeVal: newRange });
  }

  function handleChannelSelect(channel: string) {
    setSelectedChannel(channel);
    fetchAnalytics({ channelVal: channel });
  }

  function handleSentimentSelect(sent: Sentiment | "ALL") {
    setSelectedSentiment(sent);
    fetchAnalytics({ sentimentVal: sent });
  }

  return (
    <div className="space-y-5">
      {/* Top Utility Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#111827]">
              Sentiment analysis overview
            </h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-white border border-[#E5E7EB] text-[#4B5563]">
              <Sparkles className="w-3 h-3 text-[#388DC5]" />
              {data.aiProvider === "gemini"
                ? "Gemini 2.5 Flash"
                : data.aiProvider === "openai"
                  ? "OpenAI"
                  : "Local AI Pipeline"}
            </span>
          </div>
          <p className="text-[13px] text-[#6B7280] mt-0.5">
            Real-time customer intelligence across Intercom, Trustpilot, X, App Store & Surveys
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 sm:flex-none sm:w-[240px]">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search feedback or topics..."
              className="w-full rounded-xl border border-[#E5E7EB] bg-white pl-9 pr-3 py-2 text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#111827]/10"
            />
          </div>

          {/* Date Range Picker */}
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label="Date range"
              value={range}
              onChange={(e) =>
                handleRangeChange(
                  e.target.value as "all" | "30d" | "90d" | "12m"
                )
              }
              className="appearance-none rounded-xl border border-[#E5E7EB] bg-white pl-8 pr-7 py-2 text-[13px] font-medium text-[#374151] hover:border-[#D1D5DB] focus:outline-none cursor-pointer"
            >
              <option value="all">All time (2026)</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="12m">Full year (Jan–Dec)</option>
            </select>
          </div>

          {/* Quick Add Button */}
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#1F2937] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Feedback
          </button>

          {/* Export Data Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-[13px] font-medium text-[#374151] hover:bg-[#F9FAFB] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Data
            </button>
            {exportOpen && (
              <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-[#EAECEF] bg-white shadow-lg py-1 z-30">
                <button
                  type="button"
                  onClick={() => {
                    exportFeedbackToCsv(data.recentFeedback);
                    setExportOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 text-[12.5px] text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  Export Table as CSV
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportSummarySnapshotToPdf(
                      `Range: ${range.toUpperCase()}`,
                      {
                        total: data.kpis.analyzedCount,
                        positivePct: data.kpis.positivePct,
                        neutralPct: data.kpis.neutralPct,
                        negativePct: data.kpis.negativePct,
                      },
                      data.recentFeedback
                    );
                    setExportOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 text-[12.5px] text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  Export Snapshot PDF
                </button>
              </div>
            )}
          </div>

          {loading && (
            <RefreshCw className="w-4 h-4 text-[#6B7280] animate-spin" />
          )}
        </div>
      </div>

      {/* Executive KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-[#EAECEF] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between text-[12px] font-medium text-[#6B7280]">
            <span>Total Feedback</span>
            {(data.kpis.failedCount > 0 || data.kpis.pendingCount > 0) && (
              <button
                type="button"
                onClick={() => router.push("/explorer")}
                className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#C83222] hover:bg-[#FEE2E2] cursor-pointer"
              >
                {data.kpis.failedCount + data.kpis.pendingCount} queued
              </button>
            )}
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[24px] font-semibold tracking-tight text-[#111827] tabular-nums">
              {data.kpis.totalFeedback}
            </span>
            <span className="text-[12px] text-[#6B7280]">
              ({data.kpis.analyzedCount} analyzed)
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#EAECEF] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between text-[12px] font-medium text-[#6B7280]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#32A86D]" />
              Positive Sentiment
            </span>
            <span className="text-[12px] font-medium text-[#16A34A] tabular-nums">
              {data.kpis.positiveDelta >= 0 ? "+" : ""}
              {data.kpis.positiveDelta}%
            </span>
          </div>
          <div className="mt-2 text-[24px] font-semibold tracking-tight text-[#111827] tabular-nums">
            {data.kpis.positivePct}%
          </div>
        </div>

        <div className="rounded-2xl border border-[#EAECEF] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between text-[12px] font-medium text-[#6B7280]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#388DC5]" />
              Neutral Sentiment
            </span>
            <span className="text-[12px] font-medium text-[#388DC5] tabular-nums">
              {data.kpis.neutralDelta >= 0 ? "+" : ""}
              {data.kpis.neutralDelta}%
            </span>
          </div>
          <div className="mt-2 text-[24px] font-semibold tracking-tight text-[#111827] tabular-nums">
            {data.kpis.neutralPct}%
          </div>
        </div>

        <div className="rounded-2xl border border-[#EAECEF] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between text-[12px] font-medium text-[#6B7280]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#EE5336]" />
              Negative Sentiment
            </span>
            <span className="text-[12px] font-medium text-[#DC2626] tabular-nums">
              {data.kpis.negativeDelta >= 0 ? "+" : ""}
              {data.kpis.negativeDelta}%
            </span>
          </div>
          <div className="mt-2 text-[24px] font-semibold tracking-tight text-[#111827] tabular-nums">
            {data.kpis.negativePct}%
          </div>
        </div>
      </div>

      {/* Top Row: Sentiment Trend Overview + Themes & Channel Mix */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7">
          <SentimentTrendChart
            data={data.monthlyTrend}
            activeMonth={data.activeMonth}
          />
        </div>
        <div className="xl:col-span-5">
          <ThemesAndChannelsCard
            topThemes={data.topThemes}
            channelDonuts={data.channelDonuts}
            emotionsBreakdown={data.emotionsBreakdown}
            onSelectTopic={(topic) =>
              router.push(`/topics?highlight=${encodeURIComponent(topic)}`)
            }
          />
        </div>
      </div>

      {/* Middle Row: Source Performance (matching uploaded screenshot) */}
      <SourcePerformanceSection
        items={data.sourcePerformance}
        selectedChannel={selectedChannel}
        onSelectChannel={handleChannelSelect}
      />

      {/* Bottom Row: Recent Feedback Table (matching uploaded screenshot) */}
      <RecentFeedbackSection
        items={data.recentFeedback}
        selectedSource={selectedChannel}
        selectedSentiment={selectedSentiment}
        onSourceChange={handleChannelSelect}
        onSentimentChange={handleSentimentSelect}
        onSelectFeedback={(item) => setActiveDrawerItem(item)}
      />

      {/* Quick Add Modal */}
      <QuickAddModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onCreated={() => {
          fetchAnalytics();
        }}
      />

      {/* Slide-over Inspection Drawer */}
      <FeedbackDrawer
        item={activeDrawerItem}
        onClose={() => setActiveDrawerItem(null)}
        onUpdated={(updated) => {
          setActiveDrawerItem(updated);
          fetchAnalytics();
        }}
      />
    </div>
  );
}
