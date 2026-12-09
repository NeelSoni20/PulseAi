import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createFeedbackEntry, listFeedback } from "@/lib/repository";
import type { AnalysisStatus, FeedbackSource, Sentiment } from "@/lib/types";

const createFeedbackSchema = z.object({
  customerName: z.string().max(120).optional(),
  channelName: z.string().max(60).optional(),
  rawText: z.string().min(3, "Feedback text must be at least 3 characters."),
  source: z.enum(["EMAIL", "CHAT", "SOCIAL", "SURVEY"]).optional(),
  rating: z.number().int().min(1).max(5).nullable().optional(),
  productTag: z.string().max(80).nullable().optional(),
  submittedAt: z.string().optional(),
  analyzeImmediately: z.boolean().optional(),
  simulateFailure: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const ratingParam = sp.get("rating");
    const parsedRating = ratingParam ? Number(ratingParam) : null;

    const result = await listFeedback({
      search: sp.get("search") ?? undefined,
      source: (sp.get("source") as FeedbackSource | "ALL") ?? undefined,
      channelName: sp.get("channelName") ?? undefined,
      sentiment: (sp.get("sentiment") as Sentiment | "ALL") ?? undefined,
      status: (sp.get("status") as AnalysisStatus | "ALL") ?? undefined,
      topic: sp.get("topic") ?? undefined,
      rating: Number.isFinite(parsedRating) ? parsedRating : null,
      productTag: sp.get("productTag") ?? undefined,
      dateFrom: sp.get("dateFrom") ?? undefined,
      dateTo: sp.get("dateTo") ?? undefined,
      range: (sp.get("range") as "30d" | "90d" | "12m" | "all") ?? "all",
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to load feedback.",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createFeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payload." },
        { status: 400 }
      );
    }

    const created = await createFeedbackEntry(parsed.data);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to create feedback.",
      },
      { status: 500 }
    );
  }
}
