import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";
import { sql } from "../lib/db";
import type { Passage } from "../lib/db";

function loadPassages(): Passage[] {
  const dir = join(process.cwd(), "content", "passages");
  const files = readdirSync(dir).filter((f) => f.endsWith(".md"));

  return files.map((file) => {
    const raw = readFileSync(join(dir, file), "utf8");
    const { data, content } = matter(raw);
    const text_body = content.trim();

    const p: Passage = {
      id: data.id,
      tradition: data.tradition,
      author: data.author,
      source: data.source,
      translator: data.translator ?? null,
      license: data.license ?? "public_domain",
      text_body,
      themes: data.themes ?? [],
      contexts: data.contexts ?? [],
      tone: data.tone
    };

    if (!p.id || !p.tradition || !p.text_body) {
      throw new Error(`Passage ${file} is missing required fields`);
    }
    return p;
  });
}

async function main() {
  const passages = loadPassages();
  console.log(`Loaded ${passages.length} passages from disk.`);

  for (const p of passages) {
    await sql`
      insert into passages (id, tradition, author, source, translator, license, text_body, themes, contexts, tone)
      values (
        ${p.id}, ${p.tradition}, ${p.author}, ${p.source}, ${p.translator}, ${p.license},
        ${p.text_body}, ${p.themes}, ${p.contexts}, ${p.tone}
      )
      on conflict (id) do update set
        tradition = excluded.tradition,
        author = excluded.author,
        source = excluded.source,
        translator = excluded.translator,
        license = excluded.license,
        text_body = excluded.text_body,
        themes = excluded.themes,
        contexts = excluded.contexts,
        tone = excluded.tone
    `;
  }

  const rows = await sql`select tradition, count(*)::int as n from passages group by tradition order by tradition`;
  console.log("\nCorpus by tradition:");
  for (const r of rows as Array<{ tradition: string; n: number }>) {
    console.log(`  ${r.tradition.padEnd(22)} ${r.n}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
