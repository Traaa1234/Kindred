import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getAnthropic, CLASSIFY_MODEL } from "./claude";
import { THEMES, CONTEXTS } from "./vocabularies";

let cachedPrompt: string | null = null;

function loadPrompt(): string {
  if (cachedPrompt) return cachedPrompt;
  const raw = readFileSync(join(process.cwd(), "prompts", "classify.v1.md"), "utf8");
  cachedPrompt = raw
    .replace("{{THEMES}}", THEMES.join(", "))
    .replace("{{CONTEXTS}}", CONTEXTS.join(", "));
  return cachedPrompt;
}

export interface Classification {
  themes: string[];
  contexts: string[];
}

export async function classify(situation: string): Promise<Classification> {
  if (process.env.KINDRED_MOCK === "1") {
    return fallback(situation);
  }

  const system = loadPrompt();

  const response = await getAnthropic().messages.create({
    model: CLASSIFY_MODEL,
    max_tokens: 256,
    temperature: 0,
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: situation }]
  });

  const text = response.content
    .filter((b) => b.type === "text")
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("")
    .trim();

  let parsed: Classification;
  try {
    parsed = JSON.parse(stripFences(text));
  } catch {
    return fallback(situation);
  }

  return {
    themes: (parsed.themes ?? []).filter((t) => THEMES.includes(t as never)),
    contexts: (parsed.contexts ?? []).filter((c) => CONTEXTS.includes(c as never))
  };
}

function stripFences(s: string): string {
  return s.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
}

// Cheap keyword fallback if the Haiku call fails or returns garbage.
function fallback(situation: string): Classification {
  const s = situation.toLowerCase();
  const themes: string[] = [];
  const contexts: string[] = [];

  if (/(angry|furious|hate|rage|pissed)/.test(s)) {
    themes.push("anger", "restraint");
    contexts.push("anger");
  }
  if (/(sad|grief|loss|died|dying|funeral)/.test(s)) {
    themes.push("grief", "impermanence", "acceptance");
    contexts.push("grief", "loss");
  }
  if (/(anxious|worry|worried|nervous|scared)/.test(s)) {
    themes.push("anxiety", "fear");
    contexts.push("worry", "anxiety");
  }
  if (/(ashamed|guilty|fraud|impostor)/.test(s)) {
    themes.push("self-examination", "compassion");
    contexts.push("shame", "self-doubt");
  }
  if (/(jealous|envy|envious)/.test(s)) {
    themes.push("gratitude", "ego");
    contexts.push("envy", "comparison");
  }
  if (/(overwhelm|too much|drowning|can't keep up)/.test(s)) {
    themes.push("acceptance", "action");
    contexts.push("overwhelm");
  }

  if (themes.length === 0) themes.push("perception", "compassion");
  if (contexts.length === 0) contexts.push("daily_practice");

  return { themes, contexts };
}
