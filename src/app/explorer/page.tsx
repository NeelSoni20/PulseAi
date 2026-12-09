"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Download,
  Plus,
  RefreshCw,
  Search,
  Star,
} from "lucide-react";
import { exportFeedbackToCsv } from "@/lib/export-utils";
import type {
  AnalysisStatus,
  FeedbackDTO,
  Sentiment,
} from "@/lib/types";
import { formatShortDate } from "@/lib/utils";
import { ChannelIcon } from "@/components/layout/ChannelIcon";
import { CustomerAvatar } from "@/components/layout/CustomerAvatar";
import {
  EmotionTagPill,
  SentimentPill,
  StatusPill,
} from "@/components/shared/SentimentBadge";
import { FeedbackDrawer } from "@/components/shared/FeedbackDrawer";
import { QuickAddModal } from "@/components/dashboard/QuickAddModal";

function FeedbackExplorerContent() {
  const searchParams = useSearchParams();
  const initialTopic = searchParams.get("topic") ?? "ALL";
  const initialStatusParam = searchParams.get("status");
  const initialStatus: AnalysisStatus | "ALL" =
    initialStatusParam === "PENDING" ||
    initialStatusParam === "COMPLETED" ||
    initialStatusParam === "FAILED"
      ? initialStatusParam
      : "ALL";

  const [items, setItems] = useState<FeedbackDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [retryingAll, setRetryingAll] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [activeItem, setActiveItem] = useState<FeedbackDTO | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [channelName, setChannelName] = useState("ALL");
  const [sentiment, setSentiment] = useState<Sentiment | "ALL">("ALL");
  const [status, setStatus] = useState<AnalysisStatus | "ALL">(initialStatus);
  const [rating, setRating] = useState("ALL");
  const [topic, setTopic] = useState(initialTopic);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (channelName !== "ALL") params.set("channelName", channelName);
      if (sentiment !== "ALL") params.set("sentiment", sentiment);
      if (status !== "ALL") params.set("status", status);
      if (rating !== "ALL") params.set("rating", rating);
      if (topic !== "ALL") params.set("topic", topic);

      const res = await fetch(`/api/feedback?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok) {
        setItems(json.items ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [search, channelName, sentiment, status, rating, topic]);

  useEffect(() => {
    const t = setTimeout(fetchItems, 180);
    return () => clearTimeout(t);
  }, [fetchItems]);

  const availableTopics = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      for (const t of item.analysis?.topics ?? []) {
        set.add(t);
      }
    }
    return Array.from(set).sort();
  }, [items]);

  const queuedCount = useMemo(
    () =>
      items.filter((i) => i.status === "FAILED" || i.status === "PENDING")
        .length,
    [items]
  );

  async function handleRetrySingle(
    e: React.MouseEvent,
    id: string
  ) {
    e.stopPropagation();
    setRetryingId(id);
    try {
      const res = await fetch(`/api/feedback/${id}/retry`, { method: "POST" });
      if (res.ok) {
        await fetchItems();
      }
    } finally {
      setRetryingId(null);
    }
  }

  async function handleRetryAll() {
    setRetryingAll(true);
    try {
      const res = await fetch("/api/feedback/retry-all", { method: "POST" });
      if (res.ok) {
        await fetchItems();
      }
    } finally {
      setRetryingAll(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#111827]">
            Feedback explorer
          </h1>
          <p className="text-[13px] text-[#6B7280] mt-0.5">
            Search, filter, inspect PII-masked entries, and retry queued AI jobs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {queuedCount > 0 && (
            <button
              type="button"
              onClick={handleRetryAll}
              disabled={retryingAll}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2 text-[13px] font-medium text-[#B91C1C] hover:bg-[#FEE2E2] disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${retryingAll ? "animate-spin" : ""}`}
              />
              {retryingAll
                ? "Processing Queue..."
                : `Retry / Run Queued (${queuedCount})`}
            </button>
          )}

          <button
            type="button"
            onClick={() => exportFeedbackToCsv(items)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-[13px] font-medium text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Filtered CSV
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#1F2937] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Feedback
          </button>
        </div>
      </div>

      {/* Filters Card */}
      <section className="rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search message, customer, or product..."
              className="w-full rounded-xl border border-[#E5E7EB] pl-9 pr-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#111827]/10"
            />
          </div>

          <select
            value={channelName}
            onChange={(e) => setChannelName(e.target.value)}
            className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-[13px] text-[#374151]"
          >
            <option value="ALL">All channels</option>
            <option value="Intercom">Intercom</option>
            <option value="Trustpilot">Trustpilot</option>
            <option value="X (Twitter)">X (Twitter)</option>
            <option value="App Store">App Store</option>
            <option value="Survey">Survey</option>
            <option value="Email">Email</option>
          </select>

          <select
            value={sentiment}
            onChange={(e) => setSentiment(e.target.value as Sentiment | "ALL")}
            className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-[13px] text-[#374151]"
          >
            <option value="ALL">All sentiments</option>
            <option value="POSITIVE">Positive</option>
            <option value="NEUTRAL">Neutral</option>
            <option value="NEGATIVE">Negative</option>
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as AnalysisStatus | "ALL")}
            className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-[13px] text-[#374151]"
          >
            <option value="ALL">All statuses</option>
            <option value="COMPLETED">Completed</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
          </select>

          <div className="flex gap-2">
            <select
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-[13px] text-[#374151]"
            >
              <option value="ALL">Any rating</option>
              <option value="5">5 stars</option>
              <option value="4">4 stars</option>
              <option value="3">3 stars</option>
              <option value="2">2 stars</option>
              <option value="1">1 star</option>
            </select>
          </div>
        </div>

        {availableTopics.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[11.5px] font-medium text-[#6B7280] mr-1">
              Topic:
            </span>
            <button
              type="button"
              onClick={() => setTopic("ALL")}
              className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium border cursor-pointer ${
                topic === "ALL"
                  ? "bg-[#111827] text-white border-[#111827]"
                  : "bg-[#F9FAFB] text-[#4B5563] border-[#E5E7EB] hover:bg-[#F3F4F6]"
              }`}
            >
              All
            </button>
            {availableTopics.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTopic(t === topic ? "ALL" : t)}
                className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium border cursor-pointer ${
                  topic === t
                    ? "bg-[#111827] text-white border-[#111827]"
                    : "bg-[#F9FAFB] text-[#4B5563] border-[#E5E7EB] hover:bg-[#F3F4F6]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Explorer Table */}
      <section className="rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="rounded-xl border border-[#EAECEF] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F8FA] border-b border-[#EAECEF] divide-x divide-[#ECEEF2]">
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280]">
                    Customer
                  </th>
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280]">
                    Channel
                  </th>
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280]">
                    Sentiment & Emotion
                  </th>
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280]">
                    Topics
                  </th>
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280]">
                    Status
                  </th>
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280]">
                    Message (Sanitized)
                  </th>
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280] text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F1F4]">
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-[13px] text-[#6B7280]"
                    >
                      Loading feedback records...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-[13px] text-[#6B7280]"
                    >
                      No feedback records match your filters.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => setActiveItem(item)}
                      className="divide-x divide-[#F0F1F4] hover:bg-[#FAFBFD] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <CustomerAvatar name={item.customerName} />
                          <div>
                            <div className="text-[13px] font-medium text-[#111827] whitespace-nowrap">
                              {item.customerName}
                            </div>
                            <div className="text-[11px] text-[#9CA3AF] flex items-center gap-1.5">
                              <span>{formatShortDate(item.submittedAt)}</span>
                              {typeof item.rating === "number" && (
                                <span className="inline-flex items-center gap-0.5 text-[#D97706]">
                                  • <Star className="w-2.5 h-2.5 fill-[#F59E0B] text-[#F59E0B]" />
                                  {item.rating}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="inline-flex items-center gap-2 whitespace-nowrap">
                          <ChannelIcon
                            channelName={item.channelName}
                            size="sm"
                          />
                          <span className="text-[13px] text-[#1F2937]">
                            {item.channelName}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {item.analysis ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <SentimentPill
                              sentiment={item.analysis.sentiment}
                            />
                            <EmotionTagPill
                              emotion={item.analysis.primaryEmotion}
                            />
                          </div>
                        ) : (
                          <span className="text-[12px] text-[#9CA3AF]">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1 max-w-[180px]">
                          {(item.analysis?.topics ?? []).map((t) => (
                            <span
                              key={t}
                              className="px-2 py-0.5 rounded-md bg-[#F3F4F6] text-[11px] font-medium text-[#374151]"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <StatusPill status={item.status} />
                      </td>

                      <td className="py-3.5 px-4 max-w-[300px]">
                        <p className="text-[13px] text-[#374151] line-clamp-2">
                          {item.sanitizedText}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {item.status === "FAILED" ||
                        item.status === "PENDING" ? (
                          <button
                            type="button"
                            onClick={(e) => handleRetrySingle(e, item.id)}
                            disabled={retryingId === item.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#111827] text-white text-[11.5px] font-medium hover:bg-[#1F2937] disabled:opacity-60 cursor-pointer"
                          >
                            <RefreshCw
                              className={`w-3 h-3 ${retryingId === item.id ? "animate-spin" : ""}`}
                            />
                            Retry
                          </button>
                        ) : (
                          <span className="text-[12px] font-medium text-[#4B5563]">
                            Inspect →
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <FeedbackDrawer
        item={activeItem}
        onClose={() => setActiveItem(null)}
        onUpdated={(updated) => {
          setActiveItem(updated);
          fetchItems();
        }}
      />

      <QuickAddModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onCreated={() => fetchItems()}
      />
    </div>
  );
}

export default function FeedbackExplorerPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-[20px] border border-[#EAECEF] bg-white p-10 text-center text-[13px] text-[#6B7280]">
          Loading explorer...
        </div>
      }
    >
      <FeedbackExplorerContent />
    </Suspense>
  );
}
