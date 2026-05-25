import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";
import { TRADITIONS, TONES, THEMES, CONTEXTS } from "../lib/vocabularies";

function main() {
  const dir = join(process.cwd(), "content", "passages");
  const files = readdirSync(dir).filter((f) => f.endsWith(".md"));

  const errors: string[] = [];
  const seenIds = new Set<string>();

  for (const file of files) {
    const raw = readFileSync(join(dir, file), "utf8");
    const { data, content } = matter(raw);

    const where = `${file}`;

    if (!data.id) errors.push(`${where}: missing id`);
    if (seenIds.has(data.id)) errors.push(`${where}: duplicate id ${data.id}`);
    seenIds.add(data.id);

    if (!TRADITIONS.includes(data.tradition)) {
      errors.push(`${where}: unknown tradition "${data.tradition}"`);
    }
    if (!TONES.includes(data.tone)) {
      errors.push(`${where}: unknown tone "${data.tone}"`);
    }

    const themes: string[] = data.themes ?? [];
    for (const t of themes) {
      if (!THEMES.includes(t as never)) errors.push(`${where}: unknown theme "${t}"`);
    }

    const contexts: string[] = data.contexts ?? [];
    for (const c of contexts) {
      if (!CONTEXTS.includes(c as never)) errors.push(`${where}: unknown context "${c}"`);
    }

    if (!content.trim()) errors.push(`${where}: empty text_body`);
  }

  if (errors.length > 0) {
    console.error(`Corpus validation failed (${errors.length} errors):`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  console.log(`Corpus OK: ${files.length} passages, all tags valid.`);
}

main();
