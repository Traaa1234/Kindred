import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { z } from "zod";
import { compose } from "@/lib/compose";
import { validateResponse } from "@/lib/validate";
import { buildPool } from "@/lib/retrieve";
import { classify } from "@/lib/classify";
import { detectCrisis, detectHarmToOther } from "@/lib/crisis";
import { sql } from "@/lib/db";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";

const Body = z.object({
  situation: z.string().min(1).max(2000),
  another: z.boolean().optional(),
  excludeIds: z.array(z.string()).optional()
});

export async function POST(req: Request) {
  const json = await req.json();
  const parsed = Body.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  const { situation, another, excludeIds } = parsed.data;

  const cookieStore = cookies();
  let sessionId = cookieStore.get("kindred_session")?.value;
  if (!sessionId) {
    sessionId = randomUUID();
  }

  const crisis = detectCrisis(situation);
  const harmToOther = detectHarmToOther(situation);
  const { themes, contexts } = await classify(situation);
  const pool = await buildPool({
    themes,
    contexts,
    crisis,
    shuffle: another === true,
    excludeIds: excludeIds ?? []
  });

  let attempt = 0;
  let last: Awaited<ReturnType<typeof compose>> | null = null;
  let validation: ReturnType<typeof validateResponse> | null = null;

  while (attempt < 2) {
    attempt++;
    last = await compose({ situation, pool, crisis, harmToOther });
    validation = validateResponse(last.markdown, pool, { crisis });
    if (validation.ok) break;
    if (!validation.regenerate) break;
  }

  if (!last || !validation) {
    return NextResponse.json({ error: "Composition failed" }, { status: 500 });
  }

  if (process.env.KINDRED_MOCK !== "1") {
    try {
      await sql`
        insert into reflections (
          session_id, situation, passage_pool_ids, used_passage_ids,
          response_markdown, validation_status, validation_notes,
          prompt_version, model, latency_ms
        ) values (
          ${sessionId}, ${situation},
          ${pool.map((p) => p.id)}, ${validation.usedPassageIds},
          ${last.markdown},
          ${validation.ok ? "ok" : "failed"},
          ${JSON.stringify({ reason: validation.reason, traditions: validation.traditions, wordCount: validation.wordCount })}::jsonb,
          ${last.promptVersion}, ${last.model}, ${last.latencyMs}
        )
      `;
    } catch (err) {
      console.error("[reflect] failed to log reflection", err);
    }
  }

  const response = NextResponse.json({
    markdown: last.markdown,
    crisis,
    traditions: validation.traditions,
    wordCount: validation.wordCount,
    validation: validation.ok ? "ok" : "failed",
    reason: validation.reason ?? null,
    usedPassageIds: validation.usedPassageIds
  });

  if (!cookieStore.get("kindred_session")) {
    response.cookies.set("kindred_session", sessionId, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365
    });
  }

  return response;
}
