import { sql } from "./db";
import type { Passage } from "./db";
import { loadPassagesFromDisk } from "./passages-disk";

export interface RetrieveInput {
  themes: string[];
  contexts: string[];
  crisis: boolean;
  shuffle?: boolean;
  excludeIds?: string[];
}

const POOL_MIN = 15;
const POOL_MAX = 30;
const MIN_STOIC = 5;
const MIN_OTHER_TRADITIONS = 3;
const MIN_PER_OTHER = 2;

export async function buildPool({
  themes,
  contexts,
  crisis,
  shuffle = false,
  excludeIds = []
}: RetrieveInput): Promise<Passage[]> {
  const rows: Passage[] =
    process.env.KINDRED_MOCK === "1"
      ? loadPassagesFromDisk()
      : ((await sql`
          select id, tradition, author, source, translator, license,
                 text_body, themes, contexts, tone
          from passages
        `) as Passage[]);

  const exclude = new Set(excludeIds);
  const eligible = rows.filter((p) => !exclude.has(p.id));

  const scored = eligible
    .map((p) => ({
      p,
      score: scorePassage(p, themes, contexts, crisis) + (shuffle ? Math.random() * 2 : 0)
    }))
    .sort((a, b) => b.score - a.score);

  let chosen = scored.slice(0, POOL_MAX).map((s) => s.p);
  chosen = enforceDiversity(chosen, eligible);

  if (chosen.length < POOL_MIN) {
    const have = new Set(chosen.map((p) => p.id));
    for (const { p } of scored) {
      if (chosen.length >= POOL_MIN) break;
      if (!have.has(p.id)) {
        chosen.push(p);
        have.add(p.id);
      }
    }
  }

  return chosen.slice(0, POOL_MAX);
}

function scorePassage(
  p: Passage,
  themes: string[],
  contexts: string[],
  crisis: boolean
): number {
  const themeOverlap = countOverlap(p.themes, themes);
  const contextOverlap = countOverlap(p.contexts, contexts);
  let score = themeOverlap * 3 + contextOverlap * 2;

  // Always give Stoic passages a small floor so we have anchors even on weak overlap.
  if (p.tradition === "stoicism") score += 1;

  if (crisis && p.tone === "gentle") score += 2;
  if (crisis && p.tone === "bracing") score -= 2;

  return score;
}

function countOverlap(a: string[], b: string[]): number {
  const set = new Set(a);
  let n = 0;
  for (const x of b) if (set.has(x)) n++;
  return n;
}

function rootTradition(t: string): string {
  return t.split("_")[0];
}

function enforceDiversity(chosen: Passage[], all: Passage[]): Passage[] {
  const stoics = chosen.filter((p) => p.tradition === "stoicism");
  if (stoics.length < MIN_STOIC) {
    const more = all
      .filter((p) => p.tradition === "stoicism" && !chosen.includes(p))
      .slice(0, MIN_STOIC - stoics.length);
    chosen = [...chosen, ...more];
  }

  const traditionRoots = new Map<string, Passage[]>();
  for (const p of chosen) {
    const root = rootTradition(p.tradition);
    if (root === "stoicism") continue;
    if (!traditionRoots.has(root)) traditionRoots.set(root, []);
    traditionRoots.get(root)!.push(p);
  }

  // Need at least MIN_OTHER_TRADITIONS with MIN_PER_OTHER each.
  const qualifying = Array.from(traditionRoots.entries()).filter(
    ([, ps]) => ps.length >= MIN_PER_OTHER
  );

  if (qualifying.length < MIN_OTHER_TRADITIONS) {
    const need = MIN_OTHER_TRADITIONS - qualifying.length;
    const underrepresented = Array.from(
      new Set(all.map((p) => rootTradition(p.tradition)))
    ).filter((root) => root !== "stoicism" && !qualifying.some(([r]) => r === root));

    for (const root of underrepresented.slice(0, need)) {
      const candidates = all
        .filter((p) => rootTradition(p.tradition) === root && !chosen.includes(p))
        .slice(0, MIN_PER_OTHER);
      chosen = [...chosen, ...candidates];
    }
  }

  return chosen;
}
