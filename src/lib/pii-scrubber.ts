export interface PiiRedactionSummary {
  type: "EMAIL" | "PHONE" | "CARD" | "URL" | "ORDER_ID";
  count: number;
  samples: string[];
}

export interface ScrubResult {
  sanitizedText: string;
  redactions: PiiRedactionSummary[];
  totalRedacted: number;
}

const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const URL_REGEX = /\b(?:https?:\/\/|www\.)[^\s<>"{}|\\^`[\]]+/gi;
const CARD_REGEX = /\b(?:\d[ -]*?){13,19}\b/g;
const PHONE_REGEX =
  /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}\b/g;
const ORDER_ID_REGEX =
  /(?:#\s*)?\b(?:ORD|INV|TKT|CASE|REF|ORDER)[-#:\s]?\d{3,10}\b|#\d{4,10}\b/gi;

function collectAndReplace(
  input: string,
  regex: RegExp,
  token: string,
  type: PiiRedactionSummary["type"],
  redactions: PiiRedactionSummary[]
): string {
  const matches = input.match(regex);
  if (!matches || matches.length === 0) return input;

  redactions.push({
    type,
    count: matches.length,
    samples: matches.slice(0, 3),
  });

  return input.replace(regex, token);
}

/**
 * Masks emails, URLs, payment cards, phone numbers, and order/invoice IDs
 * locally before any text is sent to external LLM APIs.
 */
export function scrubPii(rawText: string): ScrubResult {
  const redactions: PiiRedactionSummary[] = [];
  let text = rawText;

  // Mask URLs before emails/phones to avoid partial overlaps
  text = collectAndReplace(text, URL_REGEX, "[URL_REDACTED]", "URL", redactions);
  text = collectAndReplace(
    text,
    EMAIL_REGEX,
    "[EMAIL_REDACTED]",
    "EMAIL",
    redactions
  );
  text = collectAndReplace(
    text,
    CARD_REGEX,
    "[CARD_REDACTED]",
    "CARD",
    redactions
  );
  text = collectAndReplace(
    text,
    PHONE_REGEX,
    "[PHONE_REDACTED]",
    "PHONE",
    redactions
  );
  text = collectAndReplace(
    text,
    ORDER_ID_REGEX,
    "[ORDER_ID_REDACTED]",
    "ORDER_ID",
    redactions
  );

  const totalRedacted = redactions.reduce((acc, item) => acc + item.count, 0);

  return {
    sanitizedText: text,
    redactions,
    totalRedacted,
  };
}
