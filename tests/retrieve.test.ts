import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Passage } from "@/lib/db";

const ALL_PASSAGES: Passage[] = [
  // 5 Stoic
  mkP("S-1", "stoicism", ["anger", "perception"], ["workplace_conflict"], "gentle"),
  mkP("S-2", "stoicism", ["control"], ["criticism"], "bracing"),
  mkP("S-3", "stoicism", ["restraint"], ["conflict"], "austere"),
  mkP("S-4", "stoicism", ["gratitude"], ["envy"], "gentle"),
  mkP("S-5", "stoicism", ["mortality"], ["illness"], "bracing"),
  // 2 Buddhism
  mkP("B-1", "buddhism_theravada", ["anger", "compassion"], ["conflict"], "gentle"),
  mkP("B-2", "buddhism_theravada", ["impermanence"], ["grief"], "gentle"),
  // 2 Confucianism
  mkP("T-1", "confucianism", ["reciprocity"], ["conflict"], "gentle"),
  mkP("T-2", "confucianism", ["self-examination"], ["comparison"], "austere"),
  // 2 Christianity
  mkP("C-1", "christianity", ["compassion"], ["conflict"], "bracing"),
  mkP("C-2", "christianity", ["anxiety"], ["anxiety"], "gentle")
];

function mkP(id: string, tradition: string, themes: string[], contexts: string[], tone: string): Passage {
  return {
    id,
    tradition: tradition as Passage["tradition"],
    author: "Test Author",
    source: id,
    translator: "Test",
    license: "public_domain",
    text_body: `Body of ${id}`,
    themes,
    contexts,
    tone: tone as Passage["tone"]
  };
}

vi.mock("@/lib/db", async () => {
  const actual = await vi.importActual<typeof import("@/lib/db")>("@/lib/db");
  return {
    ...actual,
    sql: (() => {
      const fn = async () => ALL_PASSAGES;
      return new Proxy(fn, { apply: () => Promise.resolve(ALL_PASSAGES) });
    })()
  };
});

let buildPool: typeof import("@/lib/retrieve").buildPool;

beforeEach(async () => {
  buildPool = (await import("@/lib/retrieve")).buildPool;
});

describe("buildPool", () => {
  it("returns a non-empty pool with at least 3 traditions", async () => {
    const pool = await buildPool({ themes: ["anger"], contexts: ["conflict"], crisis: false });
    expect(pool.length).toBeGreaterThanOrEqual(7);
    const traditions = new Set(pool.map((p) => p.tradition.split("_")[0]));
    expect(traditions.size).toBeGreaterThanOrEqual(3);
  });

  it("always includes at least 5 Stoic passages", async () => {
    const pool = await buildPool({ themes: ["compassion"], contexts: ["daily_practice"], crisis: false });
    const stoics = pool.filter((p) => p.tradition === "stoicism");
    expect(stoics.length).toBeGreaterThanOrEqual(5);
  });

  it("excludes ids passed in excludeIds", async () => {
    const pool = await buildPool({
      themes: ["anger"],
      contexts: ["conflict"],
      crisis: false,
      excludeIds: ["S-1", "B-1"]
    });
    expect(pool.find((p) => p.id === "S-1")).toBeUndefined();
    expect(pool.find((p) => p.id === "B-1")).toBeUndefined();
  });

  it("ranks anger-themed passages first when the situation is anger", async () => {
    const pool = await buildPool({ themes: ["anger"], contexts: ["conflict"], crisis: false });
    const angerIds = pool.slice(0, 3).map((p) => p.id);
    // S-1 and B-1 both have 'anger' in themes; they should sit at the front.
    expect(angerIds).toContain("S-1");
  });
});
