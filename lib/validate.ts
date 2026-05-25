import type { Passage } from "./db";
import { FORBIDDEN_PHRASES } from "./vocabularies";

export interface ValidationResult {
  ok: boolean;
  reason?: string;
  regenerate: boolean;
  usedPassageIds: string[];
  traditions: string[];
  wordCount: number;
}

const SECTION_HEADINGS = [
  "## The Stoic anchor",
  "## Resonance",
  "## Another voice",
  "## What they agree on",
  "## One thing to do",
  "## A line to carry"
];

export function validateResponse(
  markdown: string,
  pool: Passage[],
  opts: { crisis: boolean } = { crisis: false }
): ValidationResult {
  const usedPassageIds: string[] = [];
  const traditions: string[] = [];

  // 1. Section structure
  for (const heading of SECTION_HEADINGS) {
    if (!markdown.includes(heading)) {
      return {
        ok: false,
        reason: `missing section heading: ${heading}`,
        regenerate: true,
        usedPassageIds,
        traditions,
        wordCount: countWords(markdown)
      };
    }
  }

  if (opts.crisis && !markdown.includes("## Before anything else")) {
    return {
      ok: false,
      reason: "crisis flag set but '## Before anything else' block missing",
      regenerate: true,
      usedPassageIds,
      traditions,
      wordCount: countWords(markdown)
    };
  }

  // 2. Quote integrity — every blockquote must appear verbatim in some pool passage.
  const blockquotes = extractBlockquotes(markdown);
  if (blockquotes.length < 3) {
    return {
      ok: false,
      reason: `expected at least 3 blockquotes, found ${blockquotes.length}`,
      regenerate: true,
      usedPassageIds,
      traditions,
      wordCount: countWords(markdown)
    };
  }

  for (const quote of blockquotes) {
    const match = pool.find((p) => normalize(p.text_body).includes(normalize(quote)));
    if (!match) {
      return {
        ok: false,
        reason: `quote not found verbatim in pool: "${quote.slice(0, 80)}..."`,
        regenerate: true,
        usedPassageIds,
        traditions,
        wordCount: countWords(markdown)
      };
    }
    usedPassageIds.push(match.id);
    traditions.push(match.tradition);
  }

  // 3. Tradition diversity
  const distinctTraditions = new Set(traditions.map(rootTradition));
  if (distinctTraditions.size < 3) {
    return {
      ok: false,
      reason: `tradition diversity too low (${distinctTraditions.size} distinct, need 3+)`,
      regenerate: true,
      usedPassageIds,
      traditions,
      wordCount: countWords(markdown)
    };
  }

  if (traditions.length > 0 && !traditions[0].startsWith("stoicism")) {
    return {
      ok: false,
      reason: `first quote must be Stoic, was ${traditions[0]}`,
      regenerate: true,
      usedPassageIds,
      traditions,
      wordCount: countWords(markdown)
    };
  }

  // 4. Word count. Crisis responses get a higher ceiling because the
  // "## Before anything else" block adds ~50-80 words of safety scaffolding
  // that doesn't compete with the reflection itself.
  const words = countWords(markdown);
  const ceiling = opts.crisis ? 600 : 525;
  if (words > ceiling) {
    return {
      ok: false,
      reason: `over word limit (${words} > ${ceiling})`,
      regenerate: true,
      usedPassageIds,
      traditions,
      wordCount: words
    };
  }

  // 5. Forbidden phrases
  const lower = markdown.toLowerCase();
  for (const phrase of FORBIDDEN_PHRASES) {
    if (lower.includes(phrase.toLowerCase())) {
      return {
        ok: false,
        reason: `forbidden phrase: "${phrase}"`,
        regenerate: true,
        usedPassageIds,
        traditions,
        wordCount: words
      };
    }
  }

  return {
    ok: true,
    regenerate: false,
    usedPassageIds,
    traditions,
    wordCount: words
  };
}

function extractBlockquotes(md: string): string[] {
  const quotes: string[] = [];
  let current: string[] = [];

  for (const line of md.split(/\r?\n/)) {
    if (line.startsWith(">")) {
      current.push(line.replace(/^>\s?/, ""));
    } else if (current.length > 0) {
      quotes.push(stripWrappingQuotes(current.join(" ").trim()));
      current = [];
    }
  }
  if (current.length > 0) quotes.push(stripWrappingQuotes(current.join(" ").trim()));

  return quotes.filter((q) => q.length > 0);
}

// The model sometimes wraps blockquote text in straight or curly quote marks.
// Strip a single set of surrounding quotes so the verbatim check still passes.
function stripWrappingQuotes(s: string): string {
  const pairs: Array<[string, string]> = [
    ['"', '"'],
    ["'", "'"],
    ["“", "”"], // “ ”
    ["‘", "’"]  // ‘ ’
  ];
  for (const [open, close] of pairs) {
    if (s.startsWith(open) && s.endsWith(close) && s.length >= open.length + close.length) {
      return s.slice(open.length, s.length - close.length).trim();
    }
  }
  return s;
}

function normalize(s: string): string {
  // Normalize whitespace, case, curly/straight punctuation, and strip
  // ellipses the model sometimes uses to truncate long passages — so the
  // verbatim check stays robust to harmless typographic substitutions.
  return s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "—")
    .replace(/…/g, "")
    .replace(/\.{3,}/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function countWords(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

function rootTradition(t: string): string {
  return t.split("_")[0];
}
