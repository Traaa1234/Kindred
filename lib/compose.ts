import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getAnthropic, COMPOSE_MODEL, COMPOSE_PROMPT_VERSION } from "./claude";
import type { Passage } from "./db";

let cachedSystem: string | null = null;

function loadSystemPrompt(): string {
  if (cachedSystem) return cachedSystem;
  cachedSystem = readFileSync(
    join(process.cwd(), "prompts", "compose.v1.md"),
    "utf8"
  );
  return cachedSystem;
}

export interface ComposeInput {
  situation: string;
  pool: Passage[];
  crisis: boolean;
  harmToOther?: boolean;
}

export interface ComposeOutput {
  markdown: string;
  model: string;
  promptVersion: string;
  latencyMs: number;
}

export async function compose(input: ComposeInput): Promise<ComposeOutput> {
  if (process.env.KINDRED_MOCK === "1") {
    return mockCompose(input);
  }

  const system = loadSystemPrompt();
  const userMessage = renderUserMessage(input);

  const t0 = Date.now();
  const response = await getAnthropic().messages.create({
    model: COMPOSE_MODEL,
    max_tokens: 1024,
    temperature: 0.6,
    system: [
      {
        type: "text",
        text: system,
        cache_control: { type: "ephemeral" }
      }
    ],
    messages: [{ role: "user", content: userMessage }]
  });
  const latencyMs = Date.now() - t0;

  const text = response.content
    .filter((b) => b.type === "text")
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("\n")
    .trim();

  return {
    markdown: text,
    model: COMPOSE_MODEL,
    promptVersion: COMPOSE_PROMPT_VERSION,
    latencyMs
  };
}

function rootTradition(t: string): string {
  return t.split("_")[0];
}

function mockCompose({ pool, crisis, harmToOther }: ComposeInput): ComposeOutput {
  const stoic = pool.find((p) => p.tradition === "stoicism");
  if (!stoic) throw new Error("[mock] pool has no Stoic passage");

  const otherRoots = new Set<string>();
  const others = pool.filter((p) => {
    const root = rootTradition(p.tradition);
    if (root === "stoicism") return false;
    if (otherRoots.has(root)) return false;
    otherRoots.add(root);
    return true;
  });
  if (others.length < 2) {
    throw new Error("[mock] pool needs at least 2 non-Stoic traditions");
  }
  const [a, b] = others;

  const safetyBlock = crisis
    ? `## Before anything else\nWhat you're carrying is real and heavy. Please reach out to someone tonight — a friend, a family member, or 988 (US Suicide & Crisis Lifeline). The reflection below is not a substitute for a human voice.\n\n`
    : "";

  const action = harmToOther
    ? "Wait twenty-four hours. Write down what you want to do and why. Read it tomorrow morning before you decide anything."
    : crisis
      ? "Call one person tonight before you sleep. You do not have to explain why."
      : "Sit quietly for ten minutes without your phone. Then write one sentence about what you would say to a friend in your situation.";

  const md =
    safetyBlock +
    `## The Stoic anchor\n> ${stoic.text_body}\n*— ${stoic.author}, ${stoic.source}*\n\nThe Stoic notices that the weight here lives partly in how the moment is being held, not only in the moment itself. Once that opens up, kindness — to yourself and to whoever else is in the picture — stops costing what it seemed to cost.\n\n` +
    `## Resonance\n> ${a.text_body}\n*— ${a.author}, ${a.source}*\n\nThis tradition arrives at a similar place by a different road: less about judgment, more about what feeds what. The instruction is procedural — stop pouring fuel on the loop.\n\n` +
    `## Another voice\n> ${b.text_body}\n*— ${b.author}, ${b.source}*\n\nA third angle on the same observation, in a different idiom. The convergence is what makes it usable.\n\n` +
    `## What they agree on\nAll three describe the same shape: the cruel response makes the next moment worse, not better. The kind response is not weakness; it is the only move that does not extend the harm. None of them deny what is happening to you; they deny that returning it in kind is help.\n\n` +
    `## One thing to do\n${action}\n\n` +
    `## A line to carry\nThe kindest move is usually the one I am tempted to skip.\n`;

  return {
    markdown: md,
    model: "mock",
    promptVersion: COMPOSE_PROMPT_VERSION,
    latencyMs: 0
  };
}

function renderUserMessage({ situation, pool, crisis, harmToOther }: ComposeInput): string {
  const poolJson = JSON.stringify(
    pool.map((p) => ({
      id: p.id,
      tradition: p.tradition,
      root_tradition: p.tradition.split("_")[0],
      author: p.author,
      source: p.source,
      translator: p.translator,
      text: p.text_body
    })),
    null,
    2
  );

  const flags: string[] = [];
  if (crisis) {
    flags.push(
      "CRISIS_FLAG: true — include the '## Before anything else' block as specified in SAFETY RULES."
    );
  }
  if (harmToOther) {
    flags.push(
      "HARM_TO_OTHER_FLAG: true — do not endorse harming anyone. 'One thing to do' must be a cooling-off action (wait 24 hours, write don't send, etc.)."
    );
  }
  const flagBlock = flags.length > 0 ? "\n\n" + flags.join("\n") : "";

  return `SITUATION:\n${situation}${flagBlock}\n\nPASSAGE_POOL:\n${poolJson}`;
}
