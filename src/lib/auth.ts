import { DEMO_WORKSPACE_ID, DEMO_WORKSPACE_NAME } from "./seed-data";

export function isClerkConfigured(): boolean {
  const pub = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ?? "";
  const sec = process.env.CLERK_SECRET_KEY?.trim() ?? "";
  if (!pub || !sec) return false;
  if (pub.startsWith("pk_test_...") || sec.startsWith("sk_test_...")) return false;
  return pub.length > 20 && sec.length > 20;
}

export interface WorkspaceContext {
  workspaceId: string;
  workspaceName: string;
  userId: string;
  clerkEnabled: boolean;
}

export async function getWorkspaceContext(): Promise<WorkspaceContext> {
  const clerkEnabled = isClerkConfigured();
  if (!clerkEnabled) {
    return {
      workspaceId: DEMO_WORKSPACE_ID,
      workspaceName: DEMO_WORKSPACE_NAME,
      userId: "demo_owner",
      clerkEnabled: false,
    };
  }

  try {
    const { auth } = await import("@clerk/nextjs/server");
    const session = await auth();
    const workspaceId = session.orgId ?? session.userId ?? DEMO_WORKSPACE_ID;
    const workspaceName = session.orgSlug
      ? session.orgSlug.replace(/-/g, " ")
      : DEMO_WORKSPACE_NAME;

    return {
      workspaceId,
      workspaceName,
      userId: session.userId ?? "clerk_user",
      clerkEnabled: true,
    };
  } catch {
    return {
      workspaceId: DEMO_WORKSPACE_ID,
      workspaceName: DEMO_WORKSPACE_NAME,
      userId: "demo_owner",
      clerkEnabled: false,
    };
  }
}
