import { NextRequest, NextResponse } from "next/server";
import { retryFeedbackAnalysis } from "@/lib/repository";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const updated = await retryFeedbackAnalysis(id);
    if (!updated) {
      return NextResponse.json(
        { error: "Feedback entry not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ item: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Retry failed." },
      { status: 500 }
    );
  }
}
