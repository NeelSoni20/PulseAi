import { NextResponse } from "next/server";
import { getActiveAiProvider } from "@/lib/ai-analyzer";
import { isClerkConfigured } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/prisma";

export async function GET() {
  return NextResponse.json({
    ok: true,
    mode: isDatabaseConfigured() ? "postgres" : "local-demo",
    aiProvider: getActiveAiProvider(),
    clerkEnabled: isClerkConfigured(),
  });
}
