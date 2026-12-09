"use client";

import Papa from "papaparse";
import { jsPDF } from "jspdf";
import type { FeedbackDTO, SavedReportDTO } from "./types";

export function exportFeedbackToCsv(
  items: FeedbackDTO[],
  filename = "pulseai-feedback-export.csv"
) {
  const rows = items.map((item) => ({
    ID: item.id,
    Customer: item.customerName,
    Channel: item.channelName,
    Source: item.source,
    Product: item.productTag ?? "",
    Rating: item.rating ?? "",
    Status: item.status,
    Sentiment: item.analysis?.sentiment ?? "",
    Emotion: item.analysis?.primaryEmotion ?? "",
    Topics: item.analysis?.topics?.join("; ") ?? "",
    SubmittedAt: item.submittedAt,
    SanitizedText: item.sanitizedText,
    SuggestedReply: item.analysis?.suggestedReply ?? "",
  }));

  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadSampleCsvTemplate() {
  const sampleRows = [
    {
      customer_name: "Jordan Taylor",
      channel: "Intercom",
      source: "CHAT",
      rating: "5",
      product: "Analytics Suite",
      submitted_at: "2026-12-08",
      message:
        "Live chat resolved our webhook issue in 3 minutes! Reach me at jordan@clientco.io if you need #ORD-44912 details.",
    },
    {
      customer_name: "Elena Navarro",
      channel: "Trustpilot",
      source: "SURVEY",
      rating: "4",
      product: "Dashboard",
      submitted_at: "2026-12-07",
      message:
        "Love the sentiment breakdown cards, though custom date comparisons could load slightly faster.",
    },
    {
      customer_name: "Devon Brooks",
      channel: "App Store",
      source: "SOCIAL",
      rating: "2",
      product: "Mobile App",
      submitted_at: "2026-12-06",
      message:
        "Mobile app crash when filtering by negative sentiment on iOS 18. Please fix soon.",
    },
    {
      customer_name: "Aria Patel",
      channel: "Survey",
      source: "SURVEY",
      rating: "5",
      product: "AI Pipeline",
      submitted_at: "2026-12-05",
      message:
        "Automatic PII scrubbing before Gemini analysis made security sign-off effortless.",
    },
  ];

  const csv = Papa.unparse(sampleRows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", "pulseai-sample-feedback.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportReportToPdf(report: SavedReportDTO) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 44;
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > 780) {
      doc.addPage();
      y = 52;
    }
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(17, 24, 39);
  doc.text("PulseAI — Executive Business Insights", margin, y);
  y += 22;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(75, 85, 99);
  const titleLines = doc.splitTextToSize(report.title, maxWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 15 + 6;

  doc.setFontSize(9.5);
  doc.setTextColor(107, 114, 128);
  doc.text(
    `Period: ${report.dateFrom.slice(0, 10)} to ${report.dateTo.slice(0, 10)}   |   Generated: ${report.createdAt.slice(0, 10)}`,
    margin,
    y
  );
  y += 20;

  doc.setDrawColor(229, 231, 235);
  doc.line(margin, y, pageWidth - margin, y);
  y += 20;

  // Executive Summary
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(17, 24, 39);
  doc.text("Executive Summary", margin, y);
  y += 16;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(55, 65, 81);
  const summaryLines = doc.splitTextToSize(report.executiveSummary, maxWidth);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 14 + 18;

  // Recurring Issues
  ensureSpace(80);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(17, 24, 39);
  doc.text("Top Recurring Issues", margin, y);
  y += 16;

  for (const issue of report.recurringIssues) {
    ensureSpace(55);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(17, 24, 39);
    doc.text(
      `• ${issue.topic} [${issue.severity.toUpperCase()}] — ${issue.count} mentions (${issue.negativeShare}% negative)`,
      margin,
      y
    );
    y += 14;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(75, 85, 99);
    const lines = doc.splitTextToSize(issue.summary, maxWidth - 14);
    doc.text(lines, margin + 12, y);
    y += lines.length * 13 + 8;
  }

  y += 10;
  ensureSpace(80);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(17, 24, 39);
  doc.text("Actionable Recommendations", margin, y);
  y += 16;

  for (const rec of report.recommendations) {
    ensureSpace(55);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(17, 24, 39);
    doc.text(`• ${rec.title} (${rec.impact} Impact)`, margin, y);
    y += 14;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(75, 85, 99);
    const lines = doc.splitTextToSize(rec.rationale, maxWidth - 14);
    doc.text(lines, margin + 12, y);
    y += lines.length * 13 + 8;
  }

  doc.save(`pulseai-report-${report.id}.pdf`);
}

export function exportSummarySnapshotToPdf(
  title: string,
  stats: {
    total: number;
    positivePct: number;
    neutralPct: number;
    negativePct: number;
  },
  items: FeedbackDTO[]
) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 44;
  const maxWidth = doc.internal.pageSize.getWidth() - margin * 2;
  let y = 52;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("PulseAI — Sentiment Overview Snapshot", margin, y);
  y += 20;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(75, 85, 99);
  doc.text(title, margin, y);
  y += 22;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(17, 24, 39);
  doc.text(
    `Total Analyzed: ${stats.total}   |   Positive: ${stats.positivePct}%   |   Neutral: ${stats.neutralPct}%   |   Negative: ${stats.negativePct}%`,
    margin,
    y
  );
  y += 26;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Recent Sanitized Customer Feedback", margin, y);
  y += 18;

  for (const item of items.slice(0, 14)) {
    if (y > 760) {
      doc.addPage();
      y = 52;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(17, 24, 39);
    doc.text(
      `${item.customerName}  •  ${item.channelName}  •  ${item.analysis?.sentiment ?? item.status}`,
      margin,
      y
    );
    y += 13;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(75, 85, 99);
    const lines = doc.splitTextToSize(item.sanitizedText, maxWidth);
    doc.text(lines, margin, y);
    y += lines.length * 12 + 10;
  }

  doc.save("pulseai-sentiment-snapshot.pdf");
}
