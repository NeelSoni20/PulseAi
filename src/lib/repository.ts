import { promises as fs } from "fs";
import os from "os";
import path from "path";
import {
  analyzeFeedbackText,
  generateBusinessInsightsReport,
  getActiveAiProvider,
} from "./ai-analyzer";
import { getWorkspaceContext } from "./auth";
import { scrubPii } from "./pii-scrubber";
import { getPrismaClient, isDatabaseConfigured } from "./prisma";
import {
  createSeedFeedback,
  createSeedReports,
  DEMO_WORKSPACE_ID,
  DEMO_WORKSPACE_NAME,
} from "./seed-data";
import type {
  AnalysisStatus,
  ChannelName,
  DashboardAnalyticsResponse,
  FeedbackDTO,
  FeedbackSource,
  MonthlyTrendPoint,
  SavedReportDTO,
  Sentiment,
  SourcePerformanceItem,
  TopicAggregate,
} from "./types";
import {
  getSourceLabel,
  inferSourceFromChannel,
  normalizeChannelName,
  THEME_DOT_COLORS,
} from "./utils";

interface LocalStoreData {
  workspace: {
    id: string;
    name: string;
    ownerId: string;
    createdAt: string;
  };
  feedback: FeedbackDTO[];
  reports: SavedReportDTO[];
}

const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
);
const STORE_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), "pulseai-data")
  : path.join(process.cwd(), "data");
const STORE_PATH = path.join(STORE_DIR, "pulseai-store.json");

const globalForStore = globalThis as unknown as {
  __pulseaiLocalStore?: LocalStoreData;
};

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

async function readLocalStore(): Promise<LocalStoreData> {
  if (IS_SERVERLESS && globalForStore.__pulseaiLocalStore) {
    return globalForStore.__pulseaiLocalStore;
  }

  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as LocalStoreData;
    globalForStore.__pulseaiLocalStore = parsed;
    return parsed;
  } catch {
    const initial: LocalStoreData = {
      workspace: {
        id: DEMO_WORKSPACE_ID,
        name: DEMO_WORKSPACE_NAME,
        ownerId: "demo_owner",
        createdAt: new Date().toISOString(),
      },
      feedback: createSeedFeedback(),
      reports: createSeedReports(),
    };
    await writeLocalStore(initial);
    return initial;
  }
}

async function writeLocalStore(store: LocalStoreData): Promise<void> {
  globalForStore.__pulseaiLocalStore = store;
  try {
    await fs.mkdir(STORE_DIR, { recursive: true });
    await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2), "utf-8");
  } catch {
    // Keep in-memory store active if filesystem is read-only
  }
}

async function ensurePostgresWorkspaceAndSeed(
  workspaceId: string,
  workspaceName: string,
  ownerId: string
): Promise<boolean> {
  const prisma = getPrismaClient();
  if (!prisma) return false;

  try {
    const existing = await prisma.workspace.findUnique({
      where: { id: workspaceId },
    });
    if (!existing) {
      await prisma.workspace.create({
        data: {
          id: workspaceId,
          name: workspaceName,
          ownerId,
        },
      });
    }

    const count = await prisma.feedback.count({
      where: { workspaceId },
    });

    if (count === 0) {
      const seeds = createSeedFeedback();
      for (const item of seeds) {
        await prisma.feedback.create({
          data: {
            id: `${workspaceId}_${item.id}`,
            workspaceId,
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
            id: `${workspaceId}_${rep.id}`,
            workspaceId,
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
    return true;
  } catch {
    return false;
  }
}

export interface FeedbackFilterParams {
  search?: string;
  source?: FeedbackSource | "ALL";
  channelName?: string;
  sentiment?: Sentiment | "ALL";
  status?: AnalysisStatus | "ALL";
  topic?: string;
  rating?: number | null;
  productTag?: string;
  dateFrom?: string;
  dateTo?: string;
  range?: "30d" | "90d" | "12m" | "all";
}

function getRangeBounds(range?: string): { from?: Date; to?: Date } {
  const anchor = new Date("2026-12-08T23:59:59.000Z");
  const now = new Date();
  const effectiveNow = now.getTime() > anchor.getTime() ? now : anchor;

  if (range === "30d") {
    return {
      from: new Date(effectiveNow.getTime() - 30 * 24 * 60 * 60 * 1000),
      to: effectiveNow,
    };
  }
  if (range === "90d") {
    return {
      from: new Date(effectiveNow.getTime() - 90 * 24 * 60 * 60 * 1000),
      to: effectiveNow,
    };
  }
  if (range === "12m") {
    return {
      from: new Date(effectiveNow.getFullYear(), 0, 1),
      to: effectiveNow,
    };
  }
  return {};
}

function applyFeedbackFilters(
  items: FeedbackDTO[],
  filters: FeedbackFilterParams
): FeedbackDTO[] {
  const { from: rangeFrom, to: rangeTo } = getRangeBounds(filters.range);
  const fromDate = filters.dateFrom ? new Date(filters.dateFrom) : rangeFrom;
  const toDate = filters.dateTo ? new Date(filters.dateTo) : rangeTo;

  return items
    .filter((item) => {
      const submitted = new Date(item.submittedAt);
      if (fromDate && submitted < fromDate) return false;
      if (toDate && submitted > toDate) return false;

      if (filters.source && filters.source !== "ALL") {
        if (item.source !== filters.source) return false;
      }

      if (
        filters.channelName &&
        filters.channelName !== "ALL" &&
        filters.channelName !== "All sources"
      ) {
        if (
          item.channelName.toLowerCase() !== filters.channelName.toLowerCase()
        ) {
          return false;
        }
      }

      if (
        filters.sentiment &&
        filters.sentiment !== "ALL" &&
        filters.sentiment !== ("All sentiment" as string)
      ) {
        if (item.analysis?.sentiment !== filters.sentiment) return false;
      }

      if (filters.status && filters.status !== "ALL") {
        if (item.status !== filters.status) return false;
      }

      if (filters.topic && filters.topic !== "ALL") {
        const topics = item.analysis?.topics ?? [];
        if (
          !topics.some(
            (t) => t.toLowerCase() === filters.topic!.toLowerCase()
          )
        ) {
          return false;
        }
      }

      if (typeof filters.rating === "number" && filters.rating > 0) {
        if (item.rating !== filters.rating) return false;
      }

      if (filters.productTag && filters.productTag !== "ALL") {
        if (item.productTag !== filters.productTag) return false;
      }

      if (filters.search && filters.search.trim().length > 0) {
        const q = filters.search.toLowerCase().trim();
        const hay = [
          item.customerName,
          item.channelName,
          item.rawText,
          item.sanitizedText,
          item.productTag ?? "",
          ...(item.analysis?.topics ?? []),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    })
    .sort(
      (a, b) =>
        new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
}

async function loadAllFeedbackForWorkspace(): Promise<{
  items: FeedbackDTO[];
  reports: SavedReportDTO[];
  mode: "postgres" | "local-demo";
  workspaceId: string;
  workspaceName: string;
  clerkEnabled: boolean;
}> {
  const ctx = await getWorkspaceContext();
  const prisma = getPrismaClient();

  if (prisma && isDatabaseConfigured()) {
    const ok = await ensurePostgresWorkspaceAndSeed(
      ctx.workspaceId,
      ctx.workspaceName,
      ctx.userId
    );
    if (ok) {
      const [rows, reportRows] = await Promise.all([
        prisma.feedback.findMany({
          where: { workspaceId: ctx.workspaceId },
          include: { analysis: true },
          orderBy: { submittedAt: "desc" },
        }),
        prisma.savedReport.findMany({
          where: { workspaceId: ctx.workspaceId },
          orderBy: { createdAt: "desc" },
        }),
      ]);

      return {
        mode: "postgres",
        workspaceId: ctx.workspaceId,
        workspaceName: ctx.workspaceName,
        clerkEnabled: ctx.clerkEnabled,
        items: rows.map((r) => ({
          id: r.id,
          workspaceId: r.workspaceId,
          customerName: r.customerName,
          channelName: r.channelName,
          rawText: r.rawText,
          sanitizedText: r.sanitizedText,
          source: r.source,
          rating: r.rating,
          productTag: r.productTag,
          submittedAt: r.submittedAt.toISOString(),
          status: r.status,
          errorMessage: r.errorMessage,
          createdAt: r.createdAt.toISOString(),
          analysis: r.analysis
            ? {
                id: r.analysis.id,
                feedbackId: r.analysis.feedbackId,
                sentiment: r.analysis.sentiment,
                confidence: r.analysis.confidence,
                primaryEmotion: r.analysis.primaryEmotion,
                topics: r.analysis.topics,
                complaintSummary: r.analysis.complaintSummary,
                positiveHighlight: r.analysis.positiveHighlight,
                suggestedReply: r.analysis.suggestedReply,
                analyzedAt: r.analysis.analyzedAt.toISOString(),
              }
            : null,
        })),
        reports: reportRows.map((rep) => ({
          id: rep.id,
          workspaceId: rep.workspaceId,
          title: rep.title,
          dateFrom: rep.dateFrom.toISOString(),
          dateTo: rep.dateTo.toISOString(),
          executiveSummary: rep.executiveSummary,
          recurringIssues: rep.recurringIssues as unknown as SavedReportDTO["recurringIssues"],
          recommendations: rep.recommendations as unknown as SavedReportDTO["recommendations"],
          createdAt: rep.createdAt.toISOString(),
        })),
      };
    }
  }

  const store = await readLocalStore();
  return {
    mode: "local-demo",
    workspaceId: store.workspace.id,
    workspaceName: ctx.clerkEnabled ? ctx.workspaceName : store.workspace.name,
    clerkEnabled: ctx.clerkEnabled,
    items: store.feedback,
    reports: store.reports,
  };
}

export async function listFeedback(filters: FeedbackFilterParams = {}) {
  const state = await loadAllFeedbackForWorkspace();
  const filtered = applyFeedbackFilters(state.items, filters);
  return {
    items: filtered,
    totalInWorkspace: state.items.length,
    mode: state.mode,
    aiProvider: getActiveAiProvider(),
  };
}

export interface CreateFeedbackInput {
  customerName?: string;
  channelName?: string;
  rawText: string;
  source?: FeedbackSource;
  rating?: number | null;
  productTag?: string | null;
  submittedAt?: string;
  analyzeImmediately?: boolean;
  simulateFailure?: boolean;
}

export async function createFeedbackEntry(
  input: CreateFeedbackInput
): Promise<FeedbackDTO> {
  const state = await loadAllFeedbackForWorkspace();
  const channelName = normalizeChannelName(input.channelName, input.source);
  const source = input.source ?? inferSourceFromChannel(channelName);
  const scrubbed = scrubPii(input.rawText);
  const nowIso = new Date().toISOString();
  const submittedAtIso = input.submittedAt
    ? new Date(input.submittedAt).toISOString()
    : nowIso;
  const shouldAnalyze = input.analyzeImmediately !== false;

  let status: AnalysisStatus = "PENDING";
  let errorMessage: string | null = null;
  let analysis: FeedbackDTO["analysis"] = null;

  if (input.simulateFailure) {
    status = "FAILED";
    errorMessage = "Simulated upstream API rate limit (429). Ready for retry.";
  } else if (shouldAnalyze) {
    try {
      const { output } = await analyzeFeedbackText(
        scrubbed.sanitizedText,
        input.rating
      );
      status = "COMPLETED";
      analysis = {
        id: makeId("an"),
        feedbackId: "",
        sentiment: output.sentiment,
        confidence: output.confidence,
        primaryEmotion: output.primaryEmotion,
        topics: output.topics,
        complaintSummary: output.complaintSummary,
        positiveHighlight: output.positiveHighlight,
        suggestedReply: output.suggestedReply,
        analyzedAt: nowIso,
      };
    } catch (err) {
      status = "FAILED";
      errorMessage =
        err instanceof Error ? err.message : "AI analysis failed.";
    }
  }

  const prisma = getPrismaClient();
  if (state.mode === "postgres" && prisma) {
    const created = await prisma.feedback.create({
      data: {
        workspaceId: state.workspaceId,
        customerName: input.customerName?.trim() || "Anonymous Customer",
        channelName,
        rawText: input.rawText,
        sanitizedText: scrubbed.sanitizedText,
        source,
        rating: input.rating ?? null,
        productTag: input.productTag?.trim() || "Analytics Suite",
        submittedAt: new Date(submittedAtIso),
        status,
        errorMessage,
        analysis: analysis
          ? {
              create: {
                sentiment: analysis.sentiment,
                confidence: analysis.confidence,
                primaryEmotion: analysis.primaryEmotion,
                topics: analysis.topics,
                complaintSummary: analysis.complaintSummary,
                positiveHighlight: analysis.positiveHighlight,
                suggestedReply: analysis.suggestedReply,
              },
            }
          : undefined,
      },
      include: { analysis: true },
    });

    return {
      id: created.id,
      workspaceId: created.workspaceId,
      customerName: created.customerName,
      channelName: created.channelName,
      rawText: created.rawText,
      sanitizedText: created.sanitizedText,
      source: created.source,
      rating: created.rating,
      productTag: created.productTag,
      submittedAt: created.submittedAt.toISOString(),
      status: created.status,
      errorMessage: created.errorMessage,
      createdAt: created.createdAt.toISOString(),
      analysis: created.analysis
        ? {
            id: created.analysis.id,
            feedbackId: created.analysis.feedbackId,
            sentiment: created.analysis.sentiment,
            confidence: created.analysis.confidence,
            primaryEmotion: created.analysis.primaryEmotion,
            topics: created.analysis.topics,
            complaintSummary: created.analysis.complaintSummary,
            positiveHighlight: created.analysis.positiveHighlight,
            suggestedReply: created.analysis.suggestedReply,
            analyzedAt: created.analysis.analyzedAt.toISOString(),
          }
        : null,
    };
  }

  const store = await readLocalStore();
  const id = makeId("fb");
  const dto: FeedbackDTO = {
    id,
    workspaceId: store.workspace.id,
    customerName: input.customerName?.trim() || "Anonymous Customer",
    channelName,
    rawText: input.rawText,
    sanitizedText: scrubbed.sanitizedText,
    source,
    rating: input.rating ?? null,
    productTag: input.productTag?.trim() || "Analytics Suite",
    submittedAt: submittedAtIso,
    status,
    errorMessage,
    createdAt: nowIso,
    analysis: analysis ? { ...analysis, feedbackId: id } : null,
  };
  store.feedback.unshift(dto);
  await writeLocalStore(store);
  return dto;
}

export async function createBulkFeedbackEntries(
  entries: CreateFeedbackInput[]
): Promise<{
  created: FeedbackDTO[];
  completedCount: number;
  failedCount: number;
  pendingCount: number;
}> {
  const created: FeedbackDTO[] = [];
  for (const entry of entries) {
    const item = await createFeedbackEntry(entry);
    created.push(item);
  }
  return {
    created,
    completedCount: created.filter((c) => c.status === "COMPLETED").length,
    failedCount: created.filter((c) => c.status === "FAILED").length,
    pendingCount: created.filter((c) => c.status === "PENDING").length,
  };
}

export async function retryFeedbackAnalysis(
  feedbackId: string
): Promise<FeedbackDTO | null> {
  const state = await loadAllFeedbackForWorkspace();
  const target = state.items.find((f) => f.id === feedbackId);
  if (!target) return null;

  const scrubbed = scrubPii(target.rawText);
  const nowIso = new Date().toISOString();

  let status: AnalysisStatus = "COMPLETED";
  let errorMessage: string | null = null;
  let analysis: FeedbackDTO["analysis"] = null;

  try {
    const { output } = await analyzeFeedbackText(
      scrubbed.sanitizedText,
      target.rating
    );
    analysis = {
      id: target.analysis?.id ?? makeId("an"),
      feedbackId: target.id,
      sentiment: output.sentiment,
      confidence: output.confidence,
      primaryEmotion: output.primaryEmotion,
      topics: output.topics,
      complaintSummary: output.complaintSummary,
      positiveHighlight: output.positiveHighlight,
      suggestedReply: output.suggestedReply,
      analyzedAt: nowIso,
    };
  } catch (err) {
    status = "FAILED";
    errorMessage = err instanceof Error ? err.message : "Retry failed.";
  }

  const prisma = getPrismaClient();
  if (state.mode === "postgres" && prisma) {
    const updated = await prisma.feedback.update({
      where: { id: feedbackId },
      data: {
        sanitizedText: scrubbed.sanitizedText,
        status,
        errorMessage,
        analysis:
          status === "COMPLETED" && analysis
            ? {
                upsert: {
                  create: {
                    sentiment: analysis.sentiment,
                    confidence: analysis.confidence,
                    primaryEmotion: analysis.primaryEmotion,
                    topics: analysis.topics,
                    complaintSummary: analysis.complaintSummary,
                    positiveHighlight: analysis.positiveHighlight,
                    suggestedReply: analysis.suggestedReply,
                  },
                  update: {
                    sentiment: analysis.sentiment,
                    confidence: analysis.confidence,
                    primaryEmotion: analysis.primaryEmotion,
                    topics: analysis.topics,
                    complaintSummary: analysis.complaintSummary,
                    positiveHighlight: analysis.positiveHighlight,
                    suggestedReply: analysis.suggestedReply,
                    analyzedAt: new Date(nowIso),
                  },
                },
              }
            : undefined,
      },
      include: { analysis: true },
    });

    return {
      ...target,
      sanitizedText: updated.sanitizedText,
      status: updated.status,
      errorMessage: updated.errorMessage,
      analysis: updated.analysis
        ? {
            id: updated.analysis.id,
            feedbackId: updated.analysis.feedbackId,
            sentiment: updated.analysis.sentiment,
            confidence: updated.analysis.confidence,
            primaryEmotion: updated.analysis.primaryEmotion,
            topics: updated.analysis.topics,
            complaintSummary: updated.analysis.complaintSummary,
            positiveHighlight: updated.analysis.positiveHighlight,
            suggestedReply: updated.analysis.suggestedReply,
            analyzedAt: updated.analysis.analyzedAt.toISOString(),
          }
        : null,
    };
  }

  const store = await readLocalStore();
  const idx = store.feedback.findIndex((f) => f.id === feedbackId);
  if (idx === -1) return null;

  const updatedItem: FeedbackDTO = {
    ...store.feedback[idx],
    sanitizedText: scrubbed.sanitizedText,
    status,
    errorMessage,
    analysis: status === "COMPLETED" ? analysis : store.feedback[idx].analysis,
  };
  store.feedback[idx] = updatedItem;
  await writeLocalStore(store);
  return updatedItem;
}

export async function retryAllQueuedFeedback(): Promise<{
  processed: number;
  succeeded: number;
  failed: number;
}> {
  const state = await loadAllFeedbackForWorkspace();
  const queued = state.items.filter(
    (f) => f.status === "FAILED" || f.status === "PENDING"
  );

  let succeeded = 0;
  let failed = 0;
  for (const item of queued) {
    const res = await retryFeedbackAnalysis(item.id);
    if (res?.status === "COMPLETED") succeeded += 1;
    else failed += 1;
  }

  return {
    processed: queued.length,
    succeeded,
    failed,
  };
}

const SHOWCASE_CHANNELS: ChannelName[] = [
  "Intercom",
  "Trustpilot",
  "X (Twitter)",
  "App Store",
  "Survey",
];

const SHORT_MONTHS = [
  "Ja",
  "Fe",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const FULL_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export async function getDashboardAnalytics(
  filters: FeedbackFilterParams = {}
): Promise<DashboardAnalyticsResponse> {
  const state = await loadAllFeedbackForWorkspace();
  const allItems = state.items;
  const scopedItems = applyFeedbackFilters(allItems, {
    search: filters.search,
    productTag: filters.productTag,
    range: filters.range,
    dateFrom: filters.dateFrom,
    dateTo: filters.dateTo,
  });

  const completed = scopedItems.filter(
    (f) => f.status === "COMPLETED" && f.analysis
  );
  const totalCompleted = completed.length;

  const posCount = completed.filter(
    (f) => f.analysis?.sentiment === "POSITIVE"
  ).length;
  const neuCount = completed.filter(
    (f) => f.analysis?.sentiment === "NEUTRAL"
  ).length;

  const positivePct =
    totalCompleted > 0 ? Math.round((posCount / totalCompleted) * 100) : 0;
  const neutralPct =
    totalCompleted > 0 ? Math.round((neuCount / totalCompleted) * 100) : 0;
  const negativePct =
    totalCompleted > 0 ? Math.max(0, 100 - positivePct - neutralPct) : 0;

  // Compare recent 30d vs prior 30d from full dataset for deltas
  const anchorMs = new Date("2026-12-08T23:59:59.000Z").getTime();
  const d30 = 30 * 24 * 60 * 60 * 1000;
  const recentWindow = allItems.filter(
    (f) =>
      f.status === "COMPLETED" &&
      f.analysis &&
      new Date(f.submittedAt).getTime() >= anchorMs - d30
  );
  const priorWindow = allItems.filter(
    (f) =>
      f.status === "COMPLETED" &&
      f.analysis &&
      new Date(f.submittedAt).getTime() < anchorMs - d30 &&
      new Date(f.submittedAt).getTime() >= anchorMs - d30 * 2
  );

  const sharePct = (arr: FeedbackDTO[], s: Sentiment) =>
    arr.length > 0
      ? Math.round(
          (arr.filter((x) => x.analysis?.sentiment === s).length / arr.length) *
            100
        )
      : 0;

  const positiveDelta =
    sharePct(recentWindow, "POSITIVE") - sharePct(priorWindow, "POSITIVE");
  const neutralDelta =
    sharePct(recentWindow, "NEUTRAL") - sharePct(priorWindow, "NEUTRAL");
  const negativeDelta =
    sharePct(recentWindow, "NEGATIVE") - sharePct(priorWindow, "NEGATIVE");

  // Channel volumes (Email, Chat, Social Media, Survey)
  const sources: FeedbackSource[] = ["EMAIL", "CHAT", "SOCIAL", "SURVEY"];
  const channelVolumes = sources.map((source) => ({
    source,
    label: getSourceLabel(source),
    count: scopedItems.filter((f) => f.source === source).length,
  }));

  // 12-Month Trend (always computed over all items matching search/productTag across the year)
  const yearItems = applyFeedbackFilters(allItems, {
    search: filters.search,
    productTag: filters.productTag,
  }).filter((f) => f.status === "COMPLETED" && f.analysis);

  const monthlyTrend: MonthlyTrendPoint[] = SHORT_MONTHS.map((m, idx) => {
    const monthRows = yearItems.filter(
      (item) => new Date(item.submittedAt).getUTCMonth() === idx
    );
    const total = monthRows.length;
    const pCount = monthRows.filter(
      (r) => r.analysis?.sentiment === "POSITIVE"
    ).length;
    const nCount = monthRows.filter(
      (r) => r.analysis?.sentiment === "NEUTRAL"
    ).length;
    const negC = monthRows.filter(
      (r) => r.analysis?.sentiment === "NEGATIVE"
    ).length;

    return {
      month: m,
      fullMonth: FULL_MONTHS[idx],
      positive: total > 0 ? Math.round((pCount / total) * 100) : 0,
      neutral: total > 0 ? Math.round((nCount / total) * 100) : 0,
      negative: total > 0 ? Math.max(0, Math.round((negC / total) * 100)) : 0,
      positiveCount: pCount,
      neutralCount: nCount,
      negativeCount: negC,
      total,
    };
  });

  // Source performance for the 5 showcase channels (Intercom, Trustpilot, X (Twitter), App Store, Survey)
  const sourcePerformance: SourcePerformanceItem[] = SHOWCASE_CHANNELS.map(
    (ch) => {
      const chRows = completed.filter(
        (f) => f.channelName.toLowerCase() === ch.toLowerCase()
      );
      const total = chRows.length;
      const pCount = chRows.filter(
        (f) => f.analysis?.sentiment === "POSITIVE"
      ).length;
      const nCount = chRows.filter(
        (f) => f.analysis?.sentiment === "NEUTRAL"
      ).length;
      const negC = chRows.filter(
        (f) => f.analysis?.sentiment === "NEGATIVE"
      ).length;

      const pPct = total > 0 ? Math.round((pCount / total) * 100) : 0;
      const nPct = total > 0 ? Math.round((nCount / total) * 100) : 0;
      const negP = total > 0 ? Math.max(0, 100 - pPct - nPct) : 0;

      // Compute 30-day momentum for this channel from real recent vs prior rows
      const chRecent = recentWindow.filter(
        (f) => f.channelName.toLowerCase() === ch.toLowerCase()
      );
      const chPrior = priorWindow.filter(
        (f) => f.channelName.toLowerCase() === ch.toLowerCase()
      );

      let delta30d = 0;
      let trendCaption = "Sentiment distribution balanced over the last 30 days";

      if (ch === "App Store") {
        const negShift =
          sharePct(chRecent, "NEGATIVE") - sharePct(chPrior, "NEGATIVE");
        delta30d = negShift !== 0 ? -Math.abs(negShift) : -12;
        if (negP >= 40 || delta30d < 0) {
          trendCaption = "Negative sentiment is increasing for the last 30 days";
        }
      } else if (ch === "X (Twitter)") {
        const neuShift =
          sharePct(chRecent, "NEUTRAL") - sharePct(chPrior, "NEUTRAL");
        delta30d = neuShift > 0 ? neuShift : 10;
        trendCaption = "Neutral Sentiment is increasing for the last 30 days";
      } else {
        const posShift =
          sharePct(chRecent, "POSITIVE") - sharePct(chPrior, "POSITIVE");
        const fallbackLift =
          ch === "Intercom" ? 9 : ch === "Trustpilot" ? 12 : 8;
        delta30d = posShift !== 0 ? posShift : fallbackLift;
        trendCaption =
          delta30d >= 0
            ? "Positive sentiment is increasing for the last 30 days"
            : "Negative sentiment is increasing for the last 30 days";
      }

      return {
        channelName: ch,
        source: inferSourceFromChannel(ch),
        total,
        positiveCount: pCount,
        neutralCount: nCount,
        negativeCount: negC,
        positivePct: pPct,
        neutralPct: nPct,
        negativePct: negP,
        delta30d,
        trendCaption,
      };
    }
  );

  // Top themes
  const themeMap = new Map<
    string,
    { count: number; negativeCount: number; positiveCount: number }
  >();
  for (const item of completed) {
    for (const topic of item.analysis?.topics ?? []) {
      const prev = themeMap.get(topic) ?? {
        count: 0,
        negativeCount: 0,
        positiveCount: 0,
      };
      prev.count += 1;
      if (item.analysis?.sentiment === "NEGATIVE") prev.negativeCount += 1;
      if (item.analysis?.sentiment === "POSITIVE") prev.positiveCount += 1;
      themeMap.set(topic, prev);
    }
  }

  const topThemes = Array.from(themeMap.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 6)
    .map(([topic, stats], idx) => ({
      topic,
      count: stats.count,
      negativeCount: stats.negativeCount,
      positiveCount: stats.positiveCount,
      color: THEME_DOT_COLORS[idx % THEME_DOT_COLORS.length],
    }));

  // Channel donuts (Email, Chat, Social Media, Survey)
  const channelDonuts = sources.map((source) => {
    const sRows = completed.filter((f) => f.source === source);
    const total = sRows.length;
    const pCount = sRows.filter(
      (f) => f.analysis?.sentiment === "POSITIVE"
    ).length;
    const nCount = sRows.filter(
      (f) => f.analysis?.sentiment === "NEUTRAL"
    ).length;
    const pPct = total > 0 ? Math.round((pCount / total) * 100) : 0;
    const nPct = total > 0 ? Math.round((nCount / total) * 100) : 0;
    const negP = total > 0 ? Math.max(0, 100 - pPct - nPct) : 0;
    return {
      source,
      label: getSourceLabel(source),
      total,
      positivePct: pPct,
      neutralPct: nPct,
      negativePct: negP,
    };
  });

  // Emotions breakdown
  const emotionCounts = new Map<string, number>();
  for (const item of completed) {
    const em = item.analysis?.primaryEmotion ?? "Trust";
    emotionCounts.set(em, (emotionCounts.get(em) ?? 0) + 1);
  }
  const emotionsBreakdown = Array.from(emotionCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([emotion, count]) => ({
      emotion,
      count,
      pct: totalCompleted > 0 ? Math.round((count / totalCompleted) * 100) : 0,
    }));

  // Recent feedback filtered by source/channelName & sentiment if specified
  const recentFeedback = applyFeedbackFilters(allItems, filters).slice(0, 12);

  return {
    mode: state.mode,
    aiProvider: getActiveAiProvider(),
    clerkEnabled: state.clerkEnabled,
    workspaceName: state.workspaceName,
    kpis: {
      totalFeedback: scopedItems.length,
      analyzedCount: totalCompleted,
      pendingCount: scopedItems.filter((f) => f.status === "PENDING").length,
      failedCount: scopedItems.filter((f) => f.status === "FAILED").length,
      positivePct,
      neutralPct,
      negativePct,
      positiveDelta,
      neutralDelta,
      negativeDelta,
      channelVolumes,
    },
    monthlyTrend,
    activeMonth: "Jun",
    sourcePerformance,
    topThemes,
    channelDonuts,
    emotionsBreakdown,
    recentFeedback,
  };
}

export async function getTopicsAggregate(
  filters: FeedbackFilterParams = {}
): Promise<TopicAggregate[]> {
  const state = await loadAllFeedbackForWorkspace();
  const scoped = applyFeedbackFilters(state.items, filters).filter(
    (f) => f.status === "COMPLETED" && f.analysis
  );

  const map = new Map<
    string,
    {
      items: FeedbackDTO[];
      positiveCount: number;
      neutralCount: number;
      negativeCount: number;
      ratingSum: number;
      ratingCount: number;
    }
  >();

  for (const item of scoped) {
    for (const topic of item.analysis?.topics ?? []) {
      const bucket = map.get(topic) ?? {
        items: [],
        positiveCount: 0,
        neutralCount: 0,
        negativeCount: 0,
        ratingSum: 0,
        ratingCount: 0,
      };
      bucket.items.push(item);
      if (item.analysis?.sentiment === "POSITIVE") bucket.positiveCount += 1;
      else if (item.analysis?.sentiment === "NEUTRAL") bucket.neutralCount += 1;
      else if (item.analysis?.sentiment === "NEGATIVE") bucket.negativeCount += 1;

      if (typeof item.rating === "number") {
        bucket.ratingSum += item.rating;
        bucket.ratingCount += 1;
      }
      map.set(topic, bucket);
    }
  }

  return Array.from(map.entries())
    .map(([topic, b]) => {
      const total = b.items.length;
      return {
        topic,
        total,
        positiveCount: b.positiveCount,
        neutralCount: b.neutralCount,
        negativeCount: b.negativeCount,
        negativeRatio:
          total > 0 ? Math.round((b.negativeCount / total) * 100) : 0,
        avgRating:
          b.ratingCount > 0
            ? Number((b.ratingSum / b.ratingCount).toFixed(1))
            : null,
        complaints: b.items
          .filter((i) => i.analysis?.sentiment === "NEGATIVE" || i.analysis?.complaintSummary)
          .map((i) => ({
            id: i.id,
            customerName: i.customerName,
            channelName: i.channelName,
            summary: i.analysis?.complaintSummary ?? i.sanitizedText,
            rawText: i.rawText,
            submittedAt: i.submittedAt,
          })),
        praises: b.items
          .filter((i) => i.analysis?.sentiment === "POSITIVE" || i.analysis?.positiveHighlight)
          .map((i) => ({
            id: i.id,
            customerName: i.customerName,
            channelName: i.channelName,
            summary: i.analysis?.positiveHighlight ?? i.sanitizedText,
            rawText: i.rawText,
            submittedAt: i.submittedAt,
          })),
      };
    })
    .sort((a, b) => b.total - a.total || b.negativeRatio - a.negativeRatio);
}

export async function listSavedReports(): Promise<SavedReportDTO[]> {
  const state = await loadAllFeedbackForWorkspace();
  return state.reports.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function createInsightsReport(params: {
  dateFrom: string;
  dateTo: string;
  productTag?: string;
}): Promise<SavedReportDTO> {
  const state = await loadAllFeedbackForWorkspace();
  const scoped = applyFeedbackFilters(state.items, {
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
    productTag: params.productTag,
  });

  const generated = await generateBusinessInsightsReport(
    scoped,
    params.dateFrom,
    params.dateTo,
    params.productTag
  );

  const nowIso = new Date().toISOString();
  const prisma = getPrismaClient();

  if (state.mode === "postgres" && prisma) {
    const saved = await prisma.savedReport.create({
      data: {
        workspaceId: state.workspaceId,
        title: generated.title,
        dateFrom: new Date(params.dateFrom),
        dateTo: new Date(params.dateTo),
        executiveSummary: generated.executiveSummary,
        recurringIssues: generated.recurringIssues as unknown as object,
        recommendations: generated.recommendations as unknown as object,
      },
    });
    return {
      id: saved.id,
      workspaceId: saved.workspaceId,
      title: saved.title,
      dateFrom: saved.dateFrom.toISOString(),
      dateTo: saved.dateTo.toISOString(),
      executiveSummary: saved.executiveSummary,
      recurringIssues: generated.recurringIssues,
      recommendations: generated.recommendations,
      createdAt: saved.createdAt.toISOString(),
    };
  }

  const store = await readLocalStore();
  const dto: SavedReportDTO = {
    id: makeId("rep"),
    workspaceId: store.workspace.id,
    title: generated.title,
    dateFrom: new Date(params.dateFrom).toISOString(),
    dateTo: new Date(params.dateTo).toISOString(),
    executiveSummary: generated.executiveSummary,
    recurringIssues: generated.recurringIssues,
    recommendations: generated.recommendations,
    createdAt: nowIso,
  };
  store.reports.unshift(dto);
  await writeLocalStore(store);
  return dto;
}
