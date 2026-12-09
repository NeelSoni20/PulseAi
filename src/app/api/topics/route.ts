import { NextRequest, NextResponse } from "next/server";
import { getTopicsAggregate } from "@/lib/repository";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const topics = await getTopicsAggregate({
      search: sp.get("search") ?? undefined,
      range: (sp.get("range") as "30d" | "90d" | "12m" | "all") ?? "all",
      channelName: sp.get("channelName") ?? undefined,
      productTag: sp.get("productTag") ?? undefined,
    });
    return NextResponse.json({ topics });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load topics." },
      { status: 500 }
    );
  }
}
