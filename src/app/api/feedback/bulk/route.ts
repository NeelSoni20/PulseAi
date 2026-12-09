import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createBulkFeedbackEntries } from "@/lib/repository";

const bulkItemSchema = z.object({
  customerName: z.string().optional(),
  channelName: z.string().optional(),
  rawText: z.string().min(2),
  source: z.enum(["EMAIL", "CHAT", "SOCIAL", "SURVEY"]).optional(),
  rating: z.number().int().min(1).max(5).nullable().optional(),
  productTag: z.string().nullable().optional(),
  submittedAt: z.string().optional(),
  analyzeImmediately: z.boolean().optional(),
});

const bulkPayloadSchema = z.object({
  entries: z.array(bulkItemSchema).min(1).max(500),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = bulkPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid CSV payload." },
        { status: 400 }
      );
    }

    const result = await createBulkFeedbackEntries(parsed.data.entries);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Bulk import failed." },
      { status: 500 }
    );
  }
}
