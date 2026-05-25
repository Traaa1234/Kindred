import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { getEnv } from "./env";

let cached: NeonQueryFunction<false, false> | null = null;

function client(): NeonQueryFunction<false, false> {
  if (cached) return cached;
  const url = getEnv("DATABASE_URL");
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and fill it in."
    );
  }
  cached = neon(url);
  return cached;
}

// Wrap a callable target so the Proxy's `apply` trap fires when sql is invoked
// as a tagged template (sql`SELECT ...`) or as a function (sql(string, params)).
const target = function () {
  /* placeholder — never directly invoked */
} as unknown as NeonQueryFunction<false, false>;

export const sql = new Proxy(target, {
  apply(_t, _thisArg, args: unknown[]) {
    const c = client() as unknown as (...a: unknown[]) => unknown;
    return c(...args);
  },
  get(_t, prop) {
    const c = client() as unknown as Record<string | symbol, unknown>;
    return c[prop];
  }
}) as unknown as NeonQueryFunction<false, false>;

export type Tradition =
  | "stoicism"
  | "buddhism_theravada"
  | "buddhism_mahayana"
  | "buddhism_zen"
  | "taoism"
  | "confucianism"
  | "hinduism"
  | "sufism"
  | "islam"
  | "judaism"
  | "christianity"
  | "jainism"
  | "indigenous";

export type Tone = "gentle" | "bracing" | "austere" | "paradoxical";

export interface Passage {
  id: string;
  tradition: Tradition;
  author: string;
  source: string;
  translator: string | null;
  license: string;
  text_body: string;
  themes: string[];
  contexts: string[];
  tone: Tone;
}
