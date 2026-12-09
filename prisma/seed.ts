import { PrismaClient } from "@prisma/client";
import {
  createSeedFeedback,
  createSeedReports,
  DEMO_WORKSPACE_ID,
  DEMO_WORKSPACE_NAME,
} from "../src/lib/seed-data";

const prisma = new PrismaClient();

async function main() {
  await prisma.workspace.upsert({
    where: { id: DEMO_WORKSPACE_ID },
    update: { name: DEMO_WORKSPACE_NAME },
    create: {
      id: DEMO_WORKSPACE_ID,
      name: DEMO_WORKSPACE_NAME,
      ownerId: "demo_owner",
    },
  });

  const existingCount = await prisma.feedback.count({
    where: { workspaceId: DEMO_WORKSPACE_ID },
  });

  if (existingCount === 0) {
    const seeds = createSeedFeedback();
    for (const item of seeds) {
      await prisma.feedback.create({
        data: {
          id: item.id,
          workspaceId: DEMO_WORKSPACE_ID,
          customerName: item.customerName,
          channelName: item.channelName,
          rawText: item.rawText,
          sanitizedText: item.sanitizedText,
          source: item.source,
          rating: item.rating,
          productTag: item.productTag,
          submittedAt: new Date(item.submittedAt),
          status: item.status,
          errorMessage: item.errorMessage,
          analysis: item.analysis
            ? {
                create: {
                  sentiment: item.analysis.sentiment,
                  confidence: item.analysis.confidence,
                  primaryEmotion: item.analysis.primaryEmotion,
                  topics: item.analysis.topics,
                  complaintSummary: item.analysis.complaintSummary,
                  positiveHighlight: item.analysis.positiveHighlight,
                  suggestedReply: item.analysis.suggestedReply,
                  analyzedAt: new Date(item.analysis.analyzedAt),
                },
              }
            : undefined,
        },
      });
    }

    const reports = createSeedReports();
    for (const rep of reports) {
      await prisma.savedReport.create({
        data: {
          id: rep.id,
          workspaceId: DEMO_WORKSPACE_ID,
          title: rep.title,
          dateFrom: new Date(rep.dateFrom),
          dateTo: new Date(rep.dateTo),
          executiveSummary: rep.executiveSummary,
          recurringIssues: rep.recurringIssues as unknown as object,
          recommendations: rep.recommendations as unknown as object,
        },
      });
    }
  }

  console.log("Seeded PulseAI PostgreSQL workspace successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
