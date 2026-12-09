"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Star,
  ThumbsUp,
} from "lucide-react";
import type { TopicAggregate } from "@/lib/types";
import { formatShortDate } from "@/lib/utils";

function TopicsHubContent() {
  const searchParams = useSearchParams();
  const highlightParam = searchParams.get("highlight");
  const [topics, setTopics] = useState<TopicAggregate[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedTopic, setExpandedTopic] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"volume" | "negative">("volume");

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch("/api/topics", { cache: "no-store" });
        const data = await res.json();
        const list = (data.topics ?? []) as TopicAggregate[];
        setTopics(list);
        if (highlightParam) {
          const match = list.find(
            (t) => t.topic.toLowerCase() === highlightParam.toLowerCase()
          );
          if (match) {
            setExpandedTopic(match.topic);
            return;
          }
        }
        if (list.length > 0) {
          setExpandedTopic(list[0].topic);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [highlightParam]);

  const sortedTopics = [...topics].sort((a, b) =>
    sortBy === "negative"
      ? b.negativeRatio - a.negativeRatio || b.total - a.total
      : b.total - a.total || b.negativeRatio - a.negativeRatio
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#111827]">
            Topics & issues hub
          </h1>
          <p className="text-[13px] text-[#6B7280] mt-0.5">
            Complaint vs. praise clustering ranked by mention volume and negative sentiment ratio
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-white p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSortBy("volume")}
            className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium cursor-pointer ${
              sortBy === "volume"
                ? "bg-[#111827] text-white"
                : "text-[#6B7280] hover:text-[#111827]"
            }`}
          >
            Rank by Volume
          </button>
          <button
            type="button"
            onClick={() => setSortBy("negative")}
            className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium cursor-pointer ${
              sortBy === "negative"
                ? "bg-[#111827] text-white"
                : "text-[#6B7280] hover:text-[#111827]"
            }`}
          >
            Rank by Negative %
          </button>
        </div>
      </div>

      {loading ? (
        <div className="rounded-[20px] border border-[#EAECEF] bg-white p-10 text-center text-[13px] text-[#6B7280]">
          Clustering topics across customer feedback...
        </div>
      ) : (
        <div className="space-y-3.5">
          {sortedTopics.map((topic) => {
            const isOpen = expandedTopic === topic.topic;
            const posPct =
              topic.total > 0
                ? Math.round((topic.positiveCount / topic.total) * 100)
                : 0;
            const neuPct =
              topic.total > 0
                ? Math.round((topic.neutralCount / topic.total) * 100)
                : 0;
            const negPct =
              topic.total > 0 ? Math.max(0, 100 - posPct - neuPct) : 0;

            return (
              <section
                key={topic.topic}
                className="rounded-[20px] border border-[#EAECEF] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.03)] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedTopic(isOpen ? null : topic.topic)
                  }
                  className="w-full p-5 text-left flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAFBFD] transition-colors cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-[16px] font-semibold text-[#111827]">
                        {topic.topic}
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full text-[11.5px] font-medium bg-[#F3F4F6] text-[#374151]">
                        {topic.total} mentions
                      </span>
                      {topic.negativeRatio >= 40 && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11.5px] font-medium bg-[#FEF2F2] text-[#C83222] border border-[#FECACA]">
                          {topic.negativeRatio}% negative
                        </span>
                      )}
                      {topic.avgRating !== null && (
                        <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#D97706]">
                          <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                          {topic.avgRating} avg
                        </span>
                      )}
                    </div>
                    <p className="text-[12.5px] text-[#6B7280]">
                      {topic.positiveCount} praise · {topic.neutralCount}{" "}
                      neutral · {topic.negativeCount} complaints
                    </p>
                  </div>

                  <div className="flex items-center gap-4 min-w-[260px]">
                    <div className="flex-1">
                      <div className="flex items-center gap-[3px] h-2 w-full">
                        <div
                          className="h-full rounded-[3px] bg-[#32A86D]"
                          style={{ width: `${Math.max(posPct, 2)}%` }}
                        />
                        <div
                          className="h-full rounded-[3px] bg-[#388DC5]"
                          style={{ width: `${Math.max(neuPct, 2)}%` }}
                        />
                        <div
                          className="h-full rounded-[3px] bg-[#EE5336]"
                          style={{ width: `${Math.max(negPct, 2)}%` }}
                        />
                      </div>
                      <div className="mt-1 flex justify-between text-[11px] text-[#6B7280] tabular-nums">
                        <span>{posPct}% pos</span>
                        <span>{neuPct}% neu</span>
                        <span>{negPct}% neg</span>
                      </div>
                    </div>

                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#6B7280] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#6B7280] shrink-0" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-[#F0F1F4] bg-[#FCFCFD] p-5 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Complaints Cluster */}
                      <div className="rounded-xl border border-[#FECACA]/70 bg-white p-4">
                        <div className="flex items-center gap-2 text-[13px] font-semibold text-[#B91C1C] mb-3">
                          <AlertCircle className="w-4 h-4" />
                          Recurring Complaints ({topic.complaints.length})
                        </div>
                        {topic.complaints.length === 0 ? (
                          <p className="text-[12.5px] text-[#6B7280]">
                            No complaints recorded for this topic.
                          </p>
                        ) : (
                          <div className="space-y-2.5">
                            {topic.complaints.slice(0, 4).map((c) => (
                              <div
                                key={c.id}
                                className="rounded-lg bg-[#FEF2F2]/45 border border-[#FEE2E2] p-3"
                              >
                                <div className="flex items-center justify-between text-[11.5px] text-[#6B7280]">
                                  <span className="font-semibold text-[#111827]">
                                    {c.customerName} · {c.channelName}
                                  </span>
                                  <span>{formatShortDate(c.submittedAt)}</span>
                                </div>
                                <p className="text-[12.5px] text-[#374151] mt-1">
                                  {c.summary}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Praise Cluster */}
                      <div className="rounded-xl border border-[#BBF7D0]/80 bg-white p-4">
                        <div className="flex items-center gap-2 text-[13px] font-semibold text-[#15803D] mb-3">
                          <ThumbsUp className="w-4 h-4" />
                          Positive Highlights ({topic.praises.length})
                        </div>
                        {topic.praises.length === 0 ? (
                          <p className="text-[12.5px] text-[#6B7280]">
                            No praise entries recorded for this topic yet.
                          </p>
                        ) : (
                          <div className="space-y-2.5">
                            {topic.praises.slice(0, 4).map((p) => (
                              <div
                                key={p.id}
                                className="rounded-lg bg-[#ECFDF5]/50 border border-[#D1FAE5] p-3"
                              >
                                <div className="flex items-center justify-between text-[11.5px] text-[#6B7280]">
                                  <span className="font-semibold text-[#111827]">
                                    {p.customerName} · {p.channelName}
                                  </span>
                                  <span>{formatShortDate(p.submittedAt)}</span>
                                </div>
                                <p className="text-[12.5px] text-[#374151] mt-1">
                                  {p.summary}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <Link
                        href={`/explorer?topic=${encodeURIComponent(topic.topic)}`}
                        className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#111827] hover:underline"
                      >
                        Inspect all underlying entries in Explorer
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function TopicsHubPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-[20px] border border-[#EAECEF] bg-white p-10 text-center text-[13px] text-[#6B7280]">
          Loading topics...
        </div>
      }
    >
      <TopicsHubContent />
    </Suspense>
  );
}
