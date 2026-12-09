import { NextResponse } from "next/server";
import { retryAllQueuedFeedback } from "@/lib/repository";

export async function POST() {
  try {
    const summary = await retryAllQueuedFeedback();
    return NextResponse.json(summary);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Batch retry execution failed.",
      },
      { status: 500 }
    );
  }
}
