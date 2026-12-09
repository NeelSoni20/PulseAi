"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  CheckCircle2,
  Download,
  FileText,
  Sparkles,
} from "lucide-react";
import { exportReportToPdf } from "@/lib/export-utils";
import type { SavedReportDTO } from "@/lib/types";
import { formatShortDate } from "@/lib/utils";

interface PeriodComparison {
  periodA: {
    label: string;
    total: number;
    positivePct: number;
    neutralPct: number;
    negativePct: number;
  };
  periodB: {
    label: string;
    total: number;
    positivePct: number;
    neutralPct: number;
    negativePct: number;
  };
}

export default function InsightsPage() {
  const [reports, setReports] = useState<SavedReportDTO[]>([]);
  const [selectedReport, setSelectedReport] = useState<SavedReportDTO | null>(
    null
  );
  const [comparison, setComparison] = useState<PeriodComparison | null>(null);
  const [dateFrom, setDateFrom] = useState("2026-10-01");
  const [dateTo, setDateTo] = useState("2026-12-08");
  const [productTag, setProductTag] = useState("ALL");
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const params = new URLSearchParams({
        p1From: "2026-10-01",
        p1To: "2026-10-31",
        p2From: "2026-11-01",
        p2To: "2026-12-08",
      });
      const res = await fetch(`/api/insights?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (active && res.ok) {
        const list = (data.reports ?? []) as SavedReportDTO[];
        setReports(list);
        setComparison(data.comparison ?? null);
        if (list.length > 0) {
          setSelectedReport((prev) => prev ?? list[0]);
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await fetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dateFrom, dateTo, productTag }),
      });
      const data = await res.json();
      if (res.ok && data.report) {
        setReports((prev) => [data.report, ...prev]);
        setSelectedReport(data.report);
      }
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#111827]">
          AI business insights
        </h1>
        <p className="text-[13px] text-[#6B7280] mt-0.5">
          Generate executive date-range reports, compare periods, and export evidence-backed PDFs
        </p>
      </div>

      {/* Report Generator + Period Comparison */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <form
          onSubmit={handleGenerate}
          className="xl:col-span-7 rounded-[20px] border border-[#EAECEF] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-4"
        >
          <div>
            <h2 className="text-[15.5px] font-semibold text-[#111827]">
              Generate executive report
            </h2>
            <p className="text-[12.5px] text-[#6B7280]">
              Synthesize positive highlights, recurring root causes, and action items
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                From Date
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-[13px]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                To Date
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-[13px]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                Product / Service
              </label>
              <select
                value={productTag}
                onChange={(e) => setProductTag(e.target.value)}
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-[13px]"
              >
                <option value="ALL">All products</option>
                <option value="Analytics Suite">Analytics Suite</option>
                <option value="Billing & Seats">Billing & Seats</option>
                <option value="Mobile App">Mobile App</option>
                <option value="Customer Support">Customer Support</option>
                <option value="AI Pipeline">AI Pipeline</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1F2937] disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {generating ? "Generating Insights..." : "Generate & Save Report"}
            </button>
          </div>
        </form>

        {/* Period-over-Period Comparison Card */}
        <div className="xl:col-span-5 rounded-[20px] border border-[#EAECEF] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-[#388DC5]" />
            <h2 className="text-[15.5px] font-semibold text-[#111827]">
              Period-over-period shift
            </h2>
          </div>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5">
            October 2026 vs. November–December 2026
          </p>

          {comparison ? (
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[comparison.periodA, comparison.periodB].map((p, idx) => (
                <div
                  key={p.label}
                  className="rounded-xl border border-[#ECEEF2] bg-[#FCFCFD] p-3.5"
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                    {idx === 0 ? "Prior Period" : "Current Period"}
                  </div>
                  <div className="text-[12px] text-[#111827] font-medium mt-0.5">
                    {p.label}
                  </div>
                  <div className="mt-2.5 space-y-1 text-[12.5px] tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#16A34A]">Positive</span>
                      <span className="font-semibold">{p.positivePct}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#388DC5]">Neutral</span>
                      <span className="font-semibold">{p.neutralPct}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#EE5336]">Negative</span>
                      <span className="font-semibold">{p.negativePct}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 text-[13px] text-[#6B7280]">
              Loading comparison metrics...
            </div>
          )}
        </div>
      </div>

      {/* Report History + Active Report Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-2.5">
          <h3 className="text-[14px] font-semibold text-[#111827] px-1">
            Saved report history ({reports.length})
          </h3>
          <div className="space-y-2">
            {reports.map((rep) => {
              const active = selectedReport?.id === rep.id;
              return (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => setSelectedReport(rep)}
                  className={`w-full text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
                    active
                      ? "border-[#111827] bg-[#F8FAFC]"
                      : "border-[#ECEEF2] bg-white hover:bg-[#FAFBFD]"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <FileText className="w-4 h-4 text-[#4B5563] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[#111827] line-clamp-2">
                        {rep.title}
                      </div>
                      <div className="text-[11.5px] text-[#6B7280] mt-1">
                        Generated {formatShortDate(rep.createdAt)}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 rounded-[20px] border border-[#EAECEF] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          {selectedReport ? (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-[#F0F1F4]">
                <div>
                  <h2 className="text-[17px] font-semibold text-[#111827]">
                    {selectedReport.title}
                  </h2>
                  <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                    Window: {selectedReport.dateFrom.slice(0, 10)} to{" "}
                    {selectedReport.dateTo.slice(0, 10)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => exportReportToPdf(selectedReport)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-[13px] font-medium text-[#374151] hover:bg-[#F9FAFB] shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export PDF
                </button>
              </div>

              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-1.5">
                  Executive Summary
                </h3>
                <p className="text-[13.5px] leading-relaxed text-[#374151]">
                  {selectedReport.executiveSummary}
                </p>
              </div>

              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2.5">
                  Recurring Customer Issues
                </h3>
                <div className="space-y-2.5">
                  {selectedReport.recurringIssues.map((issue) => (
                    <div
                      key={issue.topic}
                      className="rounded-xl border border-[#ECEEF2] bg-[#FCFCFD] p-4"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="text-[13.5px] font-semibold text-[#111827]">
                            {issue.topic}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                              issue.severity === "high"
                                ? "bg-[#FEF2F2] text-[#B91C1C]"
                                : issue.severity === "medium"
                                  ? "bg-[#FFFBEB] text-[#B45309]"
                                  : "bg-[#F3F4F6] text-[#374151]"
                            }`}
                          >
                            {issue.severity} severity
                          </span>
                        </div>
                        <span className="text-[12px] text-[#6B7280] tabular-nums">
                          {issue.count} mentions · {issue.negativeShare}% negative ·{" "}
                          {issue.evidenceIds.length} evidence links
                        </span>
                      </div>
                      <p className="text-[13px] text-[#4B5563] mt-1.5">
                        {issue.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2.5">
                  Actionable Recommendations
                </h3>
                <div className="space-y-2.5">
                  {selectedReport.recommendations.map((rec) => (
                    <div
                      key={rec.title}
                      className="rounded-xl border border-[#D1FAE5] bg-[#ECFDF5]/40 p-4 flex items-start gap-3"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#16A34A] mt-0.5 shrink-0" />
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13.5px] font-semibold text-[#111827]">
                            {rec.title}
                          </span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-white border border-[#BBF7D0] text-[#15803D]">
                            {rec.impact} Impact
                          </span>
                        </div>
                        <p className="text-[13px] text-[#374151] mt-1">
                          {rec.rationale}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-16 text-center text-[13px] text-[#6B7280]">
              Select a report from history or generate a new executive summary.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
