import { GoogleGenAI, Type } from "@google/genai";
import type {
  EmotionTag,
  FeedbackDTO,
  RecommendationItem,
  RecurringIssueItem,
  Sentiment,
} from "./types";

export interface StructuredAnalysisOutput {
  sentiment: Sentiment;
  confidence: number;
  primaryEmotion: EmotionTag;
  topics: string[];
  complaintSummary: string | null;
  positiveHighlight: string | null;
  suggestedReply: string;
}

export interface GeneratedInsightsOutput {
  title: string;
  executiveSummary: string;
  recurringIssues: RecurringIssueItem[];
  recommendations: RecommendationItem[];
}

export function getActiveAiProvider(): "gemini" | "openai" | "local-heuristic" {
  const gemini = process.env.GEMINI_API_KEY?.trim();
  if (gemini && !gemini.startsWith("AIzaSy...") && gemini.length > 12) {
    return "gemini";
  }
  const openai = process.env.OPENAI_API_KEY?.trim();
  if (openai && !openai.startsWith("sk-...") && openai.length > 12) {
    return "openai";
  }
  return "local-heuristic";
}

const TOPIC_RULES: Array<{ topic: string; keywords: string[] }> = [
  {
    topic: "Dashboard design",
    keywords: [
      "dashboard",
      "ui",
      "ux",
      "layout",
      "interface",
      "chart",
      "filter",
      "visual",
      "design",
      "navigation",
    ],
  },
  {
    topic: "Billing",
    keywords: [
      "billing",
      "invoice",
      "charge",
      "charged",
      "pricing",
      "price",
      "subscription",
      "refund",
      "payment",
      "plan",
      "renewal",
    ],
  },
  {
    topic: "App crash",
    keywords: [
      "crash",
      "crashes",
      "freeze",
      "freezes",
      "bug",
      "broken",
      "app error",
      "500 error",
      "glitch",
      "unresponsive",
      "hang",
      "stuck",
      "mobile app",
    ],
  },
  {
    topic: "Support wait time",
    keywords: [
      "support",
      "ticket",
      "reply",
      "response",
      "wait",
      "agent",
      "helpdesk",
      "intercom",
      "representative",
      "slow response",
    ],
  },
  {
    topic: "Delivery speed",
    keywords: [
      "delivery",
      "shipping",
      "ship",
      "arrived",
      "late",
      "delay",
      "tracking",
      "courier",
      "package",
    ],
  },
  {
    topic: "Product quality",
    keywords: [
      "quality",
      "reliable",
      "reliability",
      "performance",
      "fast",
      "stable",
      "accurate",
      "analytics",
      "export",
      "report",
    ],
  },
  {
    topic: "Onboarding & Docs",
    keywords: [
      "onboarding",
      "setup",
      "documentation",
      "docs",
      "csv",
      "import",
      "integration",
      "api",
      "install",
      "guide",
    ],
  },
];

const POSITIVE_WORDS = [
  "love",
  "great",
  "awesome",
  "helpful",
  "fast",
  "smooth",
  "excellent",
  "intuitive",
  "reliable",
  "clean",
  "easy",
  "impressed",
  "fantastic",
  "recommend",
  "seamless",
  "best",
  "saved",
  "thank",
];

const NEGATIVE_WORDS = [
  "crash",
  "crashes",
  "broken",
  "slow",
  "confused",
  "confusing",
  "error",
  "bug",
  "bad",
  "terrible",
  "frustrated",
  "annoying",
  "issue",
  "problem",
  "late",
  "overcharged",
  "failed",
  "unusable",
  "wait",
  "missing",
  "cannot",
  "can't",
  "disappointed",
];

/**
 * Deterministic fallback analyzer when GEMINI_API_KEY / OPENAI_API_KEY
 * is not configured yet, producing structured sentiment, emotion, topics, and reply.
 */
function analyzeLocally(
  sanitizedText: string,
  rating?: number | null
): StructuredAnalysisOutput {
  const lower = sanitizedText.toLowerCase();

  let posHits = 0;
  let negHits = 0;
  for (const w of POSITIVE_WORDS) {
    if (lower.includes(w)) posHits += 1;
  }
  for (const w of NEGATIVE_WORDS) {
    if (lower.includes(w)) negHits += 1;
  }

  // Handle "but" / contrast clauses weighting second half slightly higher
  const contrastSplit = lower.split(/\b(?:but|however|though)\b/);
  if (contrastSplit.length > 1) {
    const secondHalf = contrastSplit.slice(1).join(" ");
    for (const w of NEGATIVE_WORDS) {
      if (secondHalf.includes(w)) negHits += 1;
    }
  }

  let sentiment: Sentiment = "NEUTRAL";
  if (typeof rating === "number") {
    if (rating >= 4 && negHits <= posHits) sentiment = "POSITIVE";
    else if (rating <= 2 || negHits > posHits + 1) sentiment = "NEGATIVE";
    else if (posHits > negHits + 1) sentiment = "POSITIVE";
    else if (negHits > posHits) sentiment = "NEGATIVE";
  } else {
    if (posHits > negHits) sentiment = "POSITIVE";
    else if (negHits > posHits) sentiment = "NEGATIVE";
  }

  // Extract topics
  const matchedTopics = TOPIC_RULES.filter((rule) =>
    rule.keywords.some((kw) => lower.includes(kw))
  ).map((r) => r.topic);

  if (matchedTopics.length === 0) {
    matchedTopics.push("Product quality");
  }

  // Determine emotion
  let primaryEmotion: EmotionTag = "Anticipation";
  if (sentiment === "POSITIVE") {
    primaryEmotion =
      lower.includes("trust") || lower.includes("reliable") || lower.includes("support")
        ? "Trust"
        : "Joy";
  } else if (sentiment === "NEGATIVE") {
    if (
      lower.includes("overcharged") ||
      lower.includes("terrible") ||
      lower.includes("unacceptable") ||
      lower.includes("crash")
    ) {
      primaryEmotion = "Anger";
    } else if (lower.includes("confused") || lower.includes("worried")) {
      primaryEmotion = "Fear";
    } else {
      primaryEmotion = "Sadness";
    }
  } else {
    primaryEmotion = lower.includes("surpris") ? "Surprise" : "Anticipation";
  }

  const confidence = Number(
    Math.min(0.96, 0.72 + Math.abs(posHits - negHits) * 0.06).toFixed(2)
  );

  const primaryTopic = matchedTopics[0];
  const complaintSummary =
    sentiment === "NEGATIVE" || (sentiment === "NEUTRAL" && negHits > 0)
      ? `Customer reported friction around ${primaryTopic.toLowerCase()}: "${sanitizedText.slice(0, 110)}${sanitizedText.length > 110 ? "..." : ""}"`
      : null;

  const positiveHighlight =
    sentiment === "POSITIVE" || posHits > 0
      ? `Customer expressed appreciation regarding ${primaryTopic.toLowerCase()}.`
      : null;

  let suggestedReply = "";
  if (sentiment === "POSITIVE") {
    suggestedReply = `Thank you for sharing this feedback! We're glad our ${primaryTopic.toLowerCase()} experience met your expectations, and our team will keep building on what you enjoy most.`;
  } else if (sentiment === "NEGATIVE") {
    suggestedReply = `Thank you for bringing this ${primaryTopic.toLowerCase()} issue to our attention. We sincerely apologize for the disruption and are reviewing the details with our team right away to resolve this for you.`;
  } else {
    suggestedReply = `Thanks for taking a moment to share your thoughts on ${primaryTopic.toLowerCase()}. Your feedback helps us prioritize upcoming improvements to make your workflow smoother.`;
  }

  return {
    sentiment,
    confidence,
    primaryEmotion,
    topics: matchedTopics.slice(0, 3),
    complaintSummary,
    positiveHighlight,
    suggestedReply,
  };
}

/**
 * Calls Gemini 2.5 Flash (or OpenAI) using strict JSON output on sanitizedText only.
 * Falls back cleanly to deterministic analysis when no API key is configured.
 */
export async function analyzeFeedbackText(
  sanitizedText: string,
  rating?: number | null
): Promise<{ output: StructuredAnalysisOutput; provider: string }> {
  const provider = getActiveAiProvider();

  if (provider === "gemini") {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
    const prompt = `Analyze the following PII-sanitized B2B customer feedback and return structured intelligence.
Feedback: "${sanitizedText}"
Optional star rating (1-5): ${rating ?? "Not provided"}

Classify:
- sentiment: POSITIVE, NEUTRAL, or NEGATIVE
- confidence: number between 0 and 1
- primaryEmotion: one of Trust, Joy, Anticipation, Surprise, Sadness, Anger, Fear
- topics: 1 to 3 concise theme labels (e.g. "Dashboard design", "Billing", "App crash", "Support wait time", "Delivery speed", "Product quality", "Onboarding & Docs")
- complaintSummary: brief sentence if there is a complaint or friction, else null
- positiveHighlight: brief sentence if there is praise or positive point, else null
- suggestedReply: concise, empathetic B2B customer response`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sentiment: {
              type: Type.STRING,
              enum: ["POSITIVE", "NEUTRAL", "NEGATIVE"],
            },
            confidence: { type: Type.NUMBER },
            primaryEmotion: {
              type: Type.STRING,
              enum: [
                "Trust",
                "Joy",
                "Anticipation",
                "Surprise",
                "Sadness",
                "Anger",
                "Fear",
              ],
            },
            topics: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            complaintSummary: { type: Type.STRING, nullable: true },
            positiveHighlight: { type: Type.STRING, nullable: true },
            suggestedReply: { type: Type.STRING },
          },
          required: [
            "sentiment",
            "confidence",
            "primaryEmotion",
            "topics",
            "suggestedReply",
          ],
        },
      },
    });

    const rawJson = response.text;
    if (!rawJson) {
      throw new Error("Gemini returned an empty structured response.");
    }
    const parsed = JSON.parse(rawJson) as StructuredAnalysisOutput;
    return {
      provider: "gemini-2.5-flash",
      output: {
        sentiment: parsed.sentiment,
        confidence: parsed.confidence ?? 0.85,
        primaryEmotion: parsed.primaryEmotion ?? "Anticipation",
        topics:
          parsed.topics && parsed.topics.length > 0
            ? parsed.topics.slice(0, 3)
            : ["Product quality"],
        complaintSummary: parsed.complaintSummary ?? null,
        positiveHighlight: parsed.positiveHighlight ?? null,
        suggestedReply: parsed.suggestedReply,
      },
    };
  }

  if (provider === "openai") {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are a B2B customer feedback analyst. Return strict JSON with keys: sentiment (POSITIVE|NEUTRAL|NEGATIVE), confidence (0-1), primaryEmotion (Trust|Joy|Anticipation|Surprise|Sadness|Anger|Fear), topics (string[]), complaintSummary (string|null), positiveHighlight (string|null), suggestedReply (string).",
          },
          {
            role: "user",
            content: `Feedback: "${sanitizedText}"\nRating: ${rating ?? "N/A"}`,
          },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`OpenAI API error: ${res.status}`);
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("OpenAI returned empty content.");
    }
    const parsed = JSON.parse(content) as StructuredAnalysisOutput;
    return { provider: "openai", output: parsed };
  }

  return {
    provider: "local-heuristic",
    output: analyzeLocally(sanitizedText, rating),
  };
}

/**
 * Generates an executive AI Business Insights report for a filtered set of feedback items.
 */
export async function generateBusinessInsightsReport(
  items: FeedbackDTO[],
  dateFrom: string,
  dateTo: string,
  productTag?: string
): Promise<GeneratedInsightsOutput> {
  const completed = items.filter((f) => f.status === "COMPLETED" && f.analysis);
  const total = completed.length;

  const posCount = completed.filter(
    (f) => f.analysis?.sentiment === "POSITIVE"
  ).length;
  const negCount = completed.filter(
    (f) => f.analysis?.sentiment === "NEGATIVE"
  ).length;

  const topicMap = new Map<
    string,
    { count: number; negCount: number; evidenceIds: string[]; samples: string[] }
  >();

  for (const item of completed) {
    const topics = item.analysis?.topics ?? ["General"];
    for (const topic of topics) {
      const entry = topicMap.get(topic) ?? {
        count: 0,
        negCount: 0,
        evidenceIds: [],
        samples: [],
      };
      entry.count += 1;
      if (item.analysis?.sentiment === "NEGATIVE") {
        entry.negCount += 1;
      }
      if (entry.evidenceIds.length < 4) {
        entry.evidenceIds.push(item.id);
        entry.samples.push(item.sanitizedText.slice(0, 120));
      }
      topicMap.set(topic, entry);
    }
  }

  const sortedIssues = Array.from(topicMap.entries())
    .sort((a, b) => b[1].negCount - a[1].negCount || b[1].count - a[1].count)
    .slice(0, 4);

  const recurringIssues: RecurringIssueItem[] = sortedIssues.map(
    ([topic, stats]) => {
      const negativeShare =
        stats.count > 0 ? Math.round((stats.negCount / stats.count) * 100) : 0;
      const severity: "high" | "medium" | "low" =
        negativeShare >= 50 || stats.negCount >= 3
          ? "high"
          : negativeShare >= 25
            ? "medium"
            : "low";
      return {
        topic,
        severity,
        count: stats.count,
        negativeShare,
        summary: `${stats.count} ${stats.count === 1 ? "mention" : "mentions"} (${negativeShare}% negative). Key customer concern centered on ${topic.toLowerCase()} experience and workflow reliability.`,
        evidenceIds: stats.evidenceIds,
      };
    }
  );

  const recommendationTemplates: Record<string, RecommendationItem> = {
    "App crash": {
      title: "Stabilize mobile & web session crash paths",
      rationale:
        "App crash reports correlate strongly with App Store 1-2 star reviews and negative sentiment spikes.",
      impact: "High",
      targetTopic: "App crash",
    },
    Billing: {
      title: "Clarify invoice line items and automate proration alerts",
      rationale:
        "Billing confusion drives repeated Intercom escalations and charge disputes after plan renewals.",
      impact: "High",
      targetTopic: "Billing",
    },
    "Support wait time": {
      title: "Introduce SLA triage for priority billing & outage tickets",
      rationale:
        "Delayed first-response times amplify frustration even when agents later resolve the root issue.",
      impact: "Medium",
      targetTopic: "Support wait time",
    },
    "Dashboard design": {
      title: "Simplify filter persistence and mobile responsiveness",
      rationale:
        "Customers love overall product capabilities but report friction navigating dense dashboard views.",
      impact: "Medium",
      targetTopic: "Dashboard design",
    },
    "Delivery speed": {
      title: "Add proactive carrier delay notifications",
      rationale:
        "Expectation gaps on fulfillment timelines account for the majority of negative survey remarks.",
      impact: "Medium",
      targetTopic: "Delivery speed",
    },
  };

  const recommendations: RecommendationItem[] = recurringIssues
    .map(
      (issue) =>
        recommendationTemplates[issue.topic] ?? {
          title: `Improve customer experience around ${issue.topic}`,
          rationale: `${issue.count} analyzed entries referenced ${issue.topic} with ${issue.negativeShare}% negative share.`,
          impact: issue.severity === "high" ? ("High" as const) : ("Medium" as const),
          targetTopic: issue.topic,
        }
    )
    .slice(0, 3);

  const posPct = total > 0 ? Math.round((posCount / total) * 100) : 0;
  const negPct = total > 0 ? Math.round((negCount / total) * 100) : 0;
  const neuPct = total > 0 ? Math.max(0, 100 - posPct - negPct) : 0;

  const scopeLabel = productTag && productTag !== "ALL" ? ` (${productTag})` : "";
  const title = `Customer Sentiment & Ops Report${scopeLabel}: ${dateFrom.slice(0, 10)} to ${dateTo.slice(0, 10)}`;

  // If Gemini is configured, enrich executiveSummary via LLM while keeping deterministic evidence links
  if (getActiveAiProvider() === "gemini" && total > 0) {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const digest = completed
        .slice(0, 25)
        .map(
          (f) =>
            `[${f.analysis?.sentiment} | ${f.channelName} | ${f.analysis?.topics.join(", ")}] ${f.sanitizedText}`
        )
        .join("\n");

      const res = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Write a crisp 3-sentence B2B executive summary for customer feedback between ${dateFrom.slice(0, 10)} and ${dateTo.slice(0, 10)}. Stats: ${total} analyzed (${posPct}% positive, ${neuPct}% neutral, ${negPct}% negative).\n\nSample sanitized feedback:\n${digest}`,
      });
      if (res.text && res.text.trim().length > 20) {
        return {
          title,
          executiveSummary: res.text.trim(),
          recurringIssues,
          recommendations,
        };
      }
    } catch {
      // Gracefully fall back to deterministic executive summary
    }
  }

  const topPositiveTopic =
    Array.from(topicMap.entries()).sort(
      (a, b) => b[1].count - b[1].negCount - (a[1].count - a[1].negCount)
    )[0]?.[0] ?? "Product quality";

  const topPainTopic = recurringIssues[0]?.topic ?? "Billing";

  const executiveSummary =
    total === 0
      ? `No completed feedback entries were found in the selected window (${dateFrom.slice(0, 10)} to ${dateTo.slice(0, 10)}). Adjust the date range or run the Batch AI Worker on pending items to generate insights.`
      : `Across ${total} analyzed customer voices${scopeLabel} between ${dateFrom.slice(0, 10)} and ${dateTo.slice(0, 10)}, overall sentiment stood at ${posPct}% Positive, ${neuPct}% Neutral, and ${negPct}% Negative. Customers consistently praised ${topPositiveTopic.toLowerCase()} across Trustpilot and Survey channels, while recurring complaints concentrated around ${topPainTopic.toLowerCase()} and mobile reliability on App Store.`;

  return {
    title,
    executiveSummary,
    recurringIssues,
    recommendations,
  };
}
