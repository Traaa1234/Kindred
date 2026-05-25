"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Carried {
  when: string;
  situation: string;
  markdown: string;
}

export default function CarriedPage() {
  const [items, setItems] = useState<Carried[] | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("kindred.carry");
      setItems(raw ? (JSON.parse(raw) as Carried[]) : []);
    } catch {
      setItems([]);
    }
  }, []);

  function clearOne(idx: number) {
    if (!items) return;
    const next = items.filter((_, i) => i !== idx);
    setItems(next);
    localStorage.setItem("kindred.carry", JSON.stringify(next));
  }

  function clearAll() {
    if (!confirm("Clear everything you've carried?")) return;
    localStorage.removeItem("kindred.carry");
    setItems([]);
  }

  return (
    <main className="mx-auto max-w-prose px-6 py-16 sm:py-24">
      <header className="mb-10 flex items-baseline justify-between">
        <h1 className="font-sans text-2xl font-medium text-ink">Carried</h1>
        <Link href="/" className="text-sm font-sans text-ink/60 hover:text-ink">
          ← Back
        </Link>
      </header>

      {items === null && <p className="text-ink/50">Loading…</p>}

      {items && items.length === 0 && (
        <p className="text-ink/60 leading-relaxed">
          Nothing carried yet. When a reflection feels worth keeping, tap{" "}
          <em>Carry this with me</em> at the bottom of it.
        </p>
      )}

      {items && items.length > 0 && (
        <div className="space-y-12">
          {items.map((c, i) => (
            <article key={c.when + i} className="border-b border-accent/15 pb-8">
              <header className="mb-3 flex items-baseline justify-between font-sans text-xs text-ink/50">
                <time>{formatDate(c.when)}</time>
                <button
                  type="button"
                  onClick={() => clearOne(i)}
                  className="text-ink/40 hover:text-ink/70"
                >
                  remove
                </button>
              </header>
              <p className="mb-4 text-sm italic text-ink/70">{c.situation}</p>
              <pre className="whitespace-pre-wrap font-serif text-ink/90">{c.markdown}</pre>
            </article>
          ))}

          <button
            type="button"
            onClick={clearAll}
            className="mt-12 text-sm font-sans text-ink/40 hover:text-ink/70"
          >
            Clear everything
          </button>
        </div>
      )}
    </main>
  );
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  } catch {
    return iso;
  }
}
