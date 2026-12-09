export type FeedbackSource = "EMAIL" | "CHAT" | "SOCIAL" | "SURVEY";
export type AnalysisStatus = "PENDING" | "COMPLETED" | "FAILED";
export type Sentiment = "POSITIVE" | "NEUTRAL" | "NEGATIVE";

export type ChannelName =
  | "Intercom"
  | "Trustpilot"
  | "X (Twitter)"
  | "App Store"
  | "Survey"
  | "Email";

export type EmotionTag =
  | "Trust"
  | "Joy"
  | "Anticipation"
  | "Surprise"
  | "Sadness"
  | "Anger"
  | "Fear";

export interface FeedbackAnalysisDTO {
  id: string;
  feedbackId: string;
  sentiment: Sentiment;
  confidence: number | null;
  primaryEmotion: string;
  topics: string[];
  complaintSummary: string | null;
  positiveHighlight: string | null;
  suggestedReply: string | null;
  analyzedAt: string;
}

export interface FeedbackDTO {
  id: string;
  workspaceId: string;
  customerName: string;
  channelName: ChannelName | string;
  rawText: string;
  sanitizedText: string;
  source: FeedbackSource;
  rating: number | null;
  productTag: string | null;
  submittedAt: string;
  status: AnalysisStatus;
  errorMessage: string | null;
  analysis: FeedbackAnalysisDTO | null;
  createdAt: string;
}

export interface RecurringIssueItem {
  topic: string;
  severity: "high" | "medium" | "low";
  count: number;
  negativeShare: number;
  summary: string;
  evidenceIds: string[];
}

export interface RecommendationItem {
  title: string;
  rationale: string;
  impact: "High" | "Medium" | "Low";
  targetTopic: string;
}

export interface SavedReportDTO {
  id: string;
  workspaceId: string;
  title: string;
  dateFrom: string;
  dateTo: string;
  executiveSummary: string;
  recurringIssues: RecurringIssueItem[];
  recommendations: RecommendationItem[];
  createdAt: string;
}

export interface SourcePerformanceItem {
  channelName: ChannelName;
  source: FeedbackSource;
  total: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  positivePct: number;
  neutralPct: number;
  negativePct: number;
  delta30d: number;
  trendCaption: string;
}

export interface MonthlyTrendPoint {
  month: string;
  fullMonth: string;
  positive: number;
  neutral: number;
  negative: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  total: number;
}

export interface TopicAggregate {
  topic: string;
  total: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  negativeRatio: number;
  avgRating: number | null;
  complaints: Array<{
    id: string;
    customerName: string;
    channelName: string;
    summary: string;
    rawText: string;
    submittedAt: string;
  }>;
  praises: Array<{
    id: string;
    customerName: string;
    channelName: string;
    summary: string;
    rawText: string;
    submittedAt: string;
  }>;
}

export interface DashboardAnalyticsResponse {
  mode: "postgres" | "local-demo";
  aiProvider: "gemini" | "openai" | "local-heuristic";
  clerkEnabled: boolean;
  workspaceName: string;
  kpis: {
    totalFeedback: number;
    analyzedCount: number;
    pendingCount: number;
    failedCount: number;
    positivePct: number;
    neutralPct: number;
    negativePct: number;
    positiveDelta: number;
    neutralDelta: number;
    negativeDelta: number;
    channelVolumes: Array<{
      source: FeedbackSource;
      label: string;
      count: number;
    }>;
  };
  monthlyTrend: MonthlyTrendPoint[];
  activeMonth: string;
  sourcePerformance: SourcePerformanceItem[];
  topThemes: Array<{
    topic: string;
    count: number;
    negativeCount: number;
    positiveCount: number;
    color: string;
  }>;
  channelDonuts: Array<{
    source: FeedbackSource;
    label: string;
    total: number;
    positivePct: number;
    neutralPct: number;
    negativePct: number;
  }>;
  emotionsBreakdown: Array<{
    emotion: string;
    count: number;
    pct: number;
  }>;
  recentFeedback: FeedbackDTO[];
}
