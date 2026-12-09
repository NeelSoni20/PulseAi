import { NextResponse, type NextRequest } from "next/server";

function hasClerkKeys(): boolean {
  const pub = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ?? "";
  const sec = process.env.CLERK_SECRET_KEY?.trim() ?? "";
  return (
    pub.length > 20 &&
    sec.length > 20 &&
    !pub.startsWith("pk_test_...") &&
    !sec.startsWith("sk_test_...")
  );
}

export async function proxy(request: NextRequest) {
  if (!hasClerkKeys()) {
    return NextResponse.next();
  }

  const { clerkMiddleware } = await import("@clerk/nextjs/server");
  const handler = clerkMiddleware();
  return handler(request, {} as never);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
