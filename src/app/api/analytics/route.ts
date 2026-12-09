import { NextRequest, NextResponse } from "next/server";
import { getDashboardAnalytics } from "@/lib/repository";
import type { FeedbackSource, Sentiment } from "@/lib/types";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const range = (sp.get("range") as "30d" | "90d" | "12m" | "all") ?? "all";
    const search = sp.get("search") ?? undefined;
    const channelName = sp.get("channelName") ?? undefined;
    const source = (sp.get("source") as FeedbackSource | "ALL") ?? undefined;
    const sentiment = (sp.get("sentiment") as Sentiment | "ALL") ?? undefined;
    const productTag = sp.get("productTag") ?? undefined;
    const dateFrom = sp.get("dateFrom") ?? undefined;
    const dateTo = sp.get("dateTo") ?? undefined;

    const data = await getDashboardAnalytics({
      range,
      search,
      channelName,
      source,
      sentiment,
      productTag,
      dateFrom,
      dateTo,
    });

    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to load analytics.",
      },
      { status: 500 }
    );
  }
}
