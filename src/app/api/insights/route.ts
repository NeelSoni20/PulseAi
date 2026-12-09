import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createInsightsReport,
  getDashboardAnalytics,
  listSavedReports,
} from "@/lib/repository";

const createReportSchema = z.object({
  dateFrom: z.string().min(4),
  dateTo: z.string().min(4),
  productTag: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const reports = await listSavedReports();

    // Optional period-over-period comparison query
    const p1From = sp.get("p1From");
    const p1To = sp.get("p1To");
    const p2From = sp.get("p2From");
    const p2To = sp.get("p2To");

    let comparison = null;
    if (p1From && p1To && p2From && p2To) {
      const [periodA, periodB] = await Promise.all([
        getDashboardAnalytics({ dateFrom: p1From, dateTo: p1To }),
        getDashboardAnalytics({ dateFrom: p2From, dateTo: p2To }),
      ]);
      comparison = {
        periodA: {
          label: `${p1From.slice(0, 10)} → ${p1To.slice(0, 10)}`,
          total: periodA.kpis.analyzedCount,
          positivePct: periodA.kpis.positivePct,
          neutralPct: periodA.kpis.neutralPct,
          negativePct: periodA.kpis.negativePct,
        },
        periodB: {
          label: `${p2From.slice(0, 10)} → ${p2To.slice(0, 10)}`,
          total: periodB.kpis.analyzedCount,
          positivePct: periodB.kpis.positivePct,
          neutralPct: periodB.kpis.neutralPct,
          negativePct: periodB.kpis.negativePct,
        },
      };
    }

    return NextResponse.json({ reports, comparison });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to load saved reports.",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid report dates." },
        { status: 400 }
      );
    }

    const report = await createInsightsReport(parsed.data);
    return NextResponse.json({ report }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to generate report.",
      },
      { status: 500 }
    );
  }
}
