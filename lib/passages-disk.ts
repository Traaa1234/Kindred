import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";
import type { Passage } from "./db";

let cached: Passage[] | null = null;

export function loadPassagesFromDisk(): Passage[] {
  if (cached) return cached;

  const dir = join(process.cwd(), "content", "passages");
  const files = readdirSync(dir).filter((f) => f.endsWith(".md"));

  cached = files.map((file) => {
    const raw = readFileSync(join(dir, file), "utf8");
    const { data, content } = matter(raw);
    return {
      id: data.id,
      tradition: data.tradition,
      author: data.author,
      source: data.source,
      translator: data.translator ?? null,
      license: data.license ?? "public_domain",
      text_body: content.trim(),
      themes: data.themes ?? [],
      contexts: data.contexts ?? [],
      tone: data.tone
    } as Passage;
  });

  return cached;
}
