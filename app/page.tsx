"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SituationInput } from "@/components/SituationInput";
import { ReflectionView, type Reflection } from "@/components/ReflectionView";
import { BreathingLoader } from "@/components/BreathingLoader";

interface ReflectionResponse extends Reflection {
  usedPassageIds: string[];
}

export default function Page() {
  const [phase, setPhase] = useState<"input" | "loading" | "result">("input");
  const [situation, setSituation] = useState<string>("");
  const [reflection, setReflection] = useState<ReflectionResponse | null>(null);
  const [lastUsedIds, setLastUsedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [carriedCount, setCarriedCount] = useState(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("kindred.carry");
      setCarriedCount(raw ? (JSON.parse(raw) as unknown[]).length : 0);
    } catch {
      setCarriedCount(0);
    }
  }, [phase]);

  async function reflect(text: string, opts: { another?: boolean } = {}) {
    setError(null);
    setSituation(text);
    setPhase("loading");
    try {
      const res = await fetch("/reflect", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          situation: text,
          another: opts.another === true,
          excludeIds: opts.another ? lastUsedIds : []
        })
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      const data = (await res.json()) as ReflectionResponse;
      setReflection(data);
      setLastUsedIds(data.usedPassageIds ?? []);
      setPhase("result");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setPhase("input");
    }
  }

  function carry() {
    if (!reflection) return;
    try {
      const stored = JSON.parse(localStorage.getItem("kindred.carry") ?? "[]");
      stored.unshift({
        when: new Date().toISOString(),
        situation,
        markdown: reflection.markdown
      });
      localStorage.setItem("kindred.carry", JSON.stringify(stored.slice(0, 20)));
    } catch {
      /* localStorage is fine to fail silently */
    }
  }

  function reset() {
    setReflection(null);
    setSituation("");
    setPhase("input");
  }

  return (
    <main className="mx-auto max-w-prose px-6 py-16 sm:py-24">
      <header className="mb-12 sm:mb-16 flex items-baseline justify-between">
        <div>
          <h1 className="font-sans text-2xl font-medium text-ink">Kindred</h1>
          <p className="mt-2 text-sm text-ink/60">
            A quiet companion. Stoic spine. Many voices.
          </p>
        </div>
        {carriedCount > 0 && (
          <Link
            href="/carried"
            className="font-sans text-sm text-ink/60 hover:text-ink"
          >
            Carried ({carriedCount})
          </Link>
        )}
      </header>

      {phase === "input" && (
        <SituationInput onSubmit={(t) => reflect(t)} />
      )}

      {phase === "loading" && <BreathingLoader />}

      {phase === "result" && reflection && (
        <ReflectionView
          reflection={reflection}
          onCarry={carry}
          onAnother={() => reflect(situation, { another: true })}
          onReset={reset}
        />
      )}

      {error && (
        <p className="mt-6 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}
    </main>
  );
}
