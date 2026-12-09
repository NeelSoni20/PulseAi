"use client";

import React, { useMemo, useState } from "react";
import Papa from "papaparse";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { downloadSampleCsvTemplate } from "@/lib/export-utils";
import { scrubPii } from "@/lib/pii-scrubber";
import type { ChannelName } from "@/lib/types";
import { inferSourceFromChannel, normalizeChannelName } from "@/lib/utils";

type CsvRow = Record<string, string>;

export default function ChannelsImportPage() {
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<CsvRow[]>([]);
  const [fileName, setFileName] = useState<string>("");

  // Column mappings
  const [mapText, setMapText] = useState("");
  const [mapCustomer, setMapCustomer] = useState("");
  const [mapChannel, setMapChannel] = useState("");
  const [mapRating, setMapRating] = useState("");
  const [mapProduct, setMapProduct] = useState("");
  const [mapDate, setMapDate] = useState("");

  const [importing, setImporting] = useState(false);
  const [importBanner, setImportBanner] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // Single entry form state
  const [customerName, setCustomerName] = useState("");
  const [channelName, setChannelName] = useState<ChannelName>("Intercom");
  const [productTag, setProductTag] = useState("Analytics Suite");
  const [rating, setRating] = useState("5");
  const [rawText, setRawText] = useState("");
  const [singleSubmitting, setSingleSubmitting] = useState(false);
  const [singleNotice, setSingleNotice] = useState<string | null>(null);
  const [runningBatch, setRunningBatch] = useState(false);

  function handleCsvFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setImportBanner(null);
    setImportError(null);

    Papa.parse<CsvRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const cols = results.meta.fields ?? [];
        setHeaders(cols);
        setRows(results.data ?? []);

        const guess = (candidates: string[]) =>
          cols.find((c) =>
            candidates.some((cand) => c.toLowerCase().includes(cand))
          ) ?? "";

        setMapText(guess(["message", "text", "feedback", "comment", "review"]));
        setMapCustomer(guess(["customer", "name", "author", "user"]));
        setMapChannel(guess(["channel", "source", "platform"]));
        setMapRating(guess(["rating", "score", "stars"]));
        setMapProduct(guess(["product", "service", "tag"]));
        setMapDate(guess(["date", "submitted", "created"]));
      },
      error: (err) => {
        setImportError(err.message);
      },
    });
  }

  const scrubbedPreview = useMemo(() => {
    if (!mapText || rows.length === 0) return [];
    return rows.slice(0, 5).map((r, i) => {
      const raw = r[mapText] ?? "";
      const scrubbed = scrubPii(raw);
      return {
        index: i + 1,
        customer: mapCustomer ? r[mapCustomer] || "Anonymous" : "Anonymous",
        channel: normalizeChannelName(mapChannel ? r[mapChannel] : "Survey"),
        raw,
        sanitized: scrubbed.sanitizedText,
        redactedCount: scrubbed.totalRedacted,
      };
    });
  }, [rows, mapText, mapCustomer, mapChannel]);

  async function handleBulkImport() {
    if (!mapText || rows.length === 0) {
      setImportError("Upload a CSV and map the Feedback Message column first.");
      return;
    }

    setImporting(true);
    setImportError(null);
    setImportBanner(null);

    try {
      const entries = rows
        .filter((r) => (r[mapText] ?? "").trim().length > 1)
        .slice(0, 200)
        .map((r) => {
          const ch = normalizeChannelName(
            mapChannel ? r[mapChannel] : "Survey"
          );
          const parsedRating =
            mapRating && r[mapRating] ? Number(r[mapRating]) : null;
          return {
            customerName:
              (mapCustomer ? r[mapCustomer] : "")?.trim() || "CSV Customer",
            channelName: ch,
            source: inferSourceFromChannel(ch),
            rawText: r[mapText].trim(),
            rating:
              parsedRating && parsedRating >= 1 && parsedRating <= 5
                ? Math.round(parsedRating)
                : null,
            productTag:
              (mapProduct ? r[mapProduct] : "")?.trim() || "Analytics Suite",
            submittedAt:
              mapDate && r[mapDate] ? r[mapDate] : new Date().toISOString(),
            analyzeImmediately: true,
          };
        });

      const res = await fetch("/api/feedback/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Bulk CSV import failed.");
      }
      setImportBanner(
        `Imported ${data.created.length} entries (${data.completedCount} analyzed, ${data.failedCount} failed, ${data.pendingCount} pending).`
      );
      setRows([]);
      setHeaders([]);
      setFileName("");
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : "Bulk CSV import failed."
      );
    } finally {
      setImporting(false);
    }
  }

  async function handleSingleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rawText.trim().length < 3) return;
    setSingleSubmitting(true);
    setSingleNotice(null);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim() || "Anonymous Customer",
          channelName,
          source: inferSourceFromChannel(channelName),
          productTag,
          rating: rating ? Number(rating) : null,
          rawText: rawText.trim(),
          analyzeImmediately: true,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSingleNotice(
          `Saved & analyzed (${data.item.analysis?.sentiment ?? data.item.status}) with local PII scrubbing.`
        );
        setCustomerName("");
        setRawText("");
      }
    } finally {
      setSingleSubmitting(false);
    }
  }

  async function handleRunBatchQueue() {
    setRunningBatch(true);
    try {
      const res = await fetch("/api/feedback/retry-all", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setImportBanner(
          `Batch worker processed ${data.processed} queued item(s): ${data.succeeded} completed, ${data.failed} failed.`
        );
      }
    } finally {
      setRunningBatch(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#111827]">
            Feedback channels & ingestion
          </h1>
          <p className="text-[13px] text-[#6B7280] mt-0.5">
            Upload bulk CSVs with column mapping, verify local PII masking, or add single entries
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={downloadSampleCsvTemplate}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-[13px] font-medium text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Sample CSV Template
          </button>

          <button
            type="button"
            onClick={handleRunBatchQueue}
            disabled={runningBatch}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#1F2937] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${runningBatch ? "animate-spin" : ""}`}
            />
            Run Batch AI Worker
          </button>
        </div>
      </div>

      {importBanner && (
        <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] px-4 py-3 text-[13px] text-[#166534] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{importBanner}</span>
        </div>
      )}

      {importError && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#B91C1C]">
          {importError}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* CSV Bulk Import Wizard */}
        <section className="xl:col-span-7 rounded-[20px] border border-[#EAECEF] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[15.5px] font-semibold text-[#111827]">
                CSV bulk import wizard
              </h2>
              <p className="text-[12.5px] text-[#6B7280]">
                Interactive column mapper + local PII scrubber preview before AI upload
              </p>
            </div>
            <FileSpreadsheet className="w-5 h-5 text-[#6B7280]" />
          </div>

          <label className="block rounded-2xl border-2 border-dashed border-[#D1D5DB] bg-[#FCFCFD] hover:border-[#9CA3AF] transition-colors p-6 text-center cursor-pointer">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvFile}
              className="hidden"
            />
            <UploadCloud className="w-7 h-7 text-[#4B5563] mx-auto" />
            <p className="mt-2 text-[13.5px] font-medium text-[#111827]">
              {fileName
                ? `Loaded: ${fileName} (${rows.length} rows)`
                : "Click to select a .csv file (or download our sample template above)"}
            </p>
            <p className="text-[12px] text-[#6B7280] mt-0.5">
              Emails, phone numbers, URLs, cards, and order IDs are masked in your browser & server before LLM analysis
            </p>
          </label>

          {headers.length > 0 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  {
                    label: "Feedback Message *",
                    val: mapText,
                    set: setMapText,
                  },
                  {
                    label: "Customer Name",
                    val: mapCustomer,
                    set: setMapCustomer,
                  },
                  {
                    label: "Channel / Source",
                    val: mapChannel,
                    set: setMapChannel,
                  },
                  { label: "Rating (1–5)", val: mapRating, set: setMapRating },
                  { label: "Product Tag", val: mapProduct, set: setMapProduct },
                  { label: "Submitted Date", val: mapDate, set: setMapDate },
                ].map((field) => (
                  <div key={field.label}>
                    <label className="block text-[11.5px] font-medium text-[#374151] mb-1">
                      {field.label}
                    </label>
                    <select
                      value={field.val}
                      onChange={(e) => field.set(e.target.value)}
                      className="w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-[12.5px]"
                    >
                      <option value="">— Skip —</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              {/* PII Scrub Preview */}
              {scrubbedPreview.length > 0 && (
                <div className="rounded-xl border border-[#DDE7F3] bg-[#F8FAFD] p-3.5 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1D4ED8]">
                    <ShieldCheck className="w-4 h-4" />
                    PII Scrubber Preview (first {scrubbedPreview.length} rows)
                  </div>
                  <div className="space-y-2">
                    {scrubbedPreview.map((row) => (
                      <div
                        key={row.index}
                        className="rounded-lg bg-white border border-[#E5E7EB] p-2.5 text-[12px]"
                      >
                        <div className="flex items-center justify-between text-[#6B7280] mb-1">
                          <span className="font-medium text-[#111827]">
                            {row.customer} · {row.channel}
                          </span>
                          <span>
                            {row.redactedCount > 0
                              ? `${row.redactedCount} PII masked`
                              : "Clean"}
                          </span>
                        </div>
                        <p className="text-[#374151] line-clamp-2">
                          {row.sanitized}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleBulkImport}
                  disabled={importing}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1F2937] disabled:opacity-60 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  {importing
                    ? "Importing & Analyzing..."
                    : `Import & Analyze ${rows.length} Row(s)`}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Single Feedback Entry Form */}
        <section className="xl:col-span-5 rounded-[20px] border border-[#EAECEF] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-4">
          <div>
            <h2 className="text-[15.5px] font-semibold text-[#111827]">
              Manual single entry
            </h2>
            <p className="text-[12.5px] text-[#6B7280]">
              Submit one customer voice directly into the PII + AI pipeline
            </p>
          </div>

          <form onSubmit={handleSingleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                Customer Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Alfredo George"
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-[13px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-1">
                  Channel
                </label>
                <select
                  value={channelName}
                  onChange={(e) =>
                    setChannelName(e.target.value as ChannelName)
                  }
                  className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-[13px]"
                >
                  <option value="Intercom">Intercom</option>
                  <option value="Trustpilot">Trustpilot</option>
                  <option value="X (Twitter)">X (Twitter)</option>
                  <option value="App Store">App Store</option>
                  <option value="Survey">Survey</option>
                  <option value="Email">Email</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-1">
                  Rating
                </label>
                <select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-[13px]"
                >
                  <option value="5">5 stars</option>
                  <option value="4">4 stars</option>
                  <option value="3">3 stars</option>
                  <option value="2">2 stars</option>
                  <option value="1">1 star</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                Product / Service Tag
              </label>
              <input
                type="text"
                value={productTag}
                onChange={(e) => setProductTag(e.target.value)}
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-[13px]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                Feedback Message
              </label>
              <textarea
                rows={4}
                required
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste raw customer message..."
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-[13px]"
              />
            </div>

            {singleNotice && (
              <div className="rounded-lg bg-[#ECFDF5] border border-[#BBF7D0] px-3 py-2 text-[12.5px] text-[#166534]">
                {singleNotice}
              </div>
            )}

            <button
              type="submit"
              disabled={singleSubmitting}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#111827] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#1F2937] disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {singleSubmitting ? "Processing..." : "Scrub PII & Analyze Entry"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
