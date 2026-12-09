"use client";

import React, { useMemo, useState } from "react";
import { ShieldCheck, Sparkles, X } from "lucide-react";
import { scrubPii } from "@/lib/pii-scrubber";
import type { ChannelName, FeedbackDTO } from "@/lib/types";
import { inferSourceFromChannel } from "@/lib/utils";

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (item: FeedbackDTO) => void;
}

const CHANNEL_CHOICES: ChannelName[] = [
  "Intercom",
  "Trustpilot",
  "X (Twitter)",
  "App Store",
  "Survey",
  "Email",
];

export function QuickAddModal({
  open,
  onClose,
  onCreated,
}: QuickAddModalProps) {
  const [customerName, setCustomerName] = useState("");
  const [channelName, setChannelName] = useState<ChannelName>("Intercom");
  const [productTag, setProductTag] = useState("Analytics Suite");
  const [rating, setRating] = useState<string>("4");
  const [rawText, setRawText] = useState("");
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const piiPreview = useMemo(() => scrubPii(rawText), [rawText]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rawText.trim().length < 3) {
      setError("Please enter at least 3 characters of feedback.");
      return;
    }

    setSubmitting(true);
    setError(null);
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
          simulateFailure,
          analyzeImmediately: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to save feedback.");
      }
      onCreated(data.item);
      setCustomerName("");
      setRawText("");
      setSimulateFailure(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save feedback.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-xl rounded-2xl border border-[#EAECEF] bg-white shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EAECEF] flex items-center justify-between bg-[#FCFCFD]">
          <div>
            <h3 className="text-[15.5px] font-semibold text-[#111827]">
              Add Customer Feedback
            </h3>
            <p className="text-[12px] text-[#6B7280] mt-0.5">
              Locally masks PII before running structured AI sentiment extraction
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                Customer Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Jordan Taylor"
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#111827]/15"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                Source Channel
              </label>
              <select
                value={channelName}
                onChange={(e) => setChannelName(e.target.value as ChannelName)}
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px] bg-white focus:outline-none focus:ring-2 focus:ring-[#111827]/15"
              >
                {CHANNEL_CHOICES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                Product / Service Tag
              </label>
              <input
                type="text"
                value={productTag}
                onChange={(e) => setProductTag(e.target.value)}
                placeholder="Analytics Suite"
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#111827]/15"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                Rating (1–5)
              </label>
              <select
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px] bg-white focus:outline-none focus:ring-2 focus:ring-[#111827]/15"
              >
                <option value="5">5 — Very Satisfied</option>
                <option value="4">4 — Satisfied</option>
                <option value="3">3 — Neutral</option>
                <option value="2">2 — Dissatisfied</option>
                <option value="1">1 — Very Dissatisfied</option>
                <option value="">No rating provided</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#374151] mb-1">
              Customer Message
            </label>
            <textarea
              rows={3}
              required
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Try pasting feedback with an email or order ID (e.g. 'Duplicate invoice #INV-4091 sent to alex@company.com')"
              className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#111827]/15"
            />
          </div>

          {/* Live PII Preview */}
          {rawText.trim().length > 0 && (
            <div className="rounded-xl border border-[#DDE7F3] bg-[#F8FAFD] p-3">
              <div className="flex items-center justify-between text-[11.5px] font-semibold text-[#1D4ED8]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Live Local PII Scrubber Preview
                </span>
                <span>
                  {piiPreview.totalRedacted > 0
                    ? `${piiPreview.totalRedacted} item(s) masked`
                    : "No PII detected"}
                </span>
              </div>
              <p className="text-[12px] text-[#374151] mt-1.5">
                {piiPreview.sanitizedText}
              </p>
            </div>
          )}

          <label className="flex items-center gap-2 text-[12px] text-[#6B7280] cursor-pointer">
            <input
              type="checkbox"
              checked={simulateFailure}
              onChange={(e) => setSimulateFailure(e.target.checked)}
              className="rounded border-[#D1D5DB]"
            />
            Simulate transient AI failure (to test the Retry Queue)
          </label>

          {error && (
            <p className="text-[12.5px] text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-[13px] font-medium text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] text-white text-[13px] font-medium hover:bg-[#1F2937] disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {submitting ? "Scrubbing & Analyzing..." : "Save & Analyze"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
