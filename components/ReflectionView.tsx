"use client";

import { useMemo } from "react";

export interface Reflection {
  markdown: string;
  crisis: boolean;
  traditions: string[];
}

export function ReflectionView({
  reflection,
  onCarry,
  onAnother,
  onReset
}: {
  reflection: Reflection;
  onCarry: () => void;
  onAnother: () => void;
  onReset: () => void;
}) {
  const html = useMemo(() => renderMarkdown(reflection.markdown), [reflection.markdown]);

  return (
    <article className="animate-[fadein_1s_ease-in] prose-kindred">
      <div dangerouslySetInnerHTML={{ __html: html }} />

      <div className="mt-12 flex flex-wrap gap-3 border-t border-accent/20 pt-6">
        <button
          type="button"
          onClick={onCarry}
          className="rounded-md border border-accent/40 px-3 py-1.5 text-sm font-sans text-ink/80 hover:border-accent hover:text-ink"
        >
          Carry this with me
        </button>
        <button
          type="button"
          onClick={onAnother}
          className="rounded-md border border-accent/40 px-3 py-1.5 text-sm font-sans text-ink/80 hover:border-accent hover:text-ink"
        >
          Try another angle
        </button>
        <button
          type="button"
          onClick={onReset}
          className="ml-auto rounded-md px-3 py-1.5 text-sm font-sans text-ink/50 hover:text-ink/80"
        >
          New reflection
        </button>
      </div>

      <style jsx global>{`
        @keyframes fadein {
          from { opacity: 0; transform: translateY(4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .prose-kindred h2 {
          font-family: Inter, system-ui, sans-serif;
          font-size: 0.95rem;
          font-weight: 500;
          letter-spacing: 0.02em;
          text-transform: uppercase;
          color: #7C5A3C;
          margin-top: 2rem;
          margin-bottom: 0.75rem;
        }
        .prose-kindred p {
          line-height: 1.7;
          margin-bottom: 1rem;
          color: #1F2937;
        }
        .prose-kindred blockquote {
          border-left: 2px solid #7C5A3C;
          padding-left: 1rem;
          margin: 1rem 0;
          font-style: italic;
          color: rgba(31,41,55,0.9);
        }
        .prose-kindred em {
          color: rgba(31,41,55,0.7);
          font-size: 0.9rem;
        }
      `}</style>
    </article>
  );
}

// Minimal markdown -> HTML. We only need: ## headings, > blockquotes, *italics*, paragraphs.
function renderMarkdown(md: string): string {
  const lines = md.split(/\r?\n/);
  const out: string[] = [];
  let inBlockquote = false;
  let inParagraph = false;

  const closeParagraph = () => {
    if (inParagraph) {
      out.push("</p>");
      inParagraph = false;
    }
  };
  const closeBlockquote = () => {
    if (inBlockquote) {
      out.push("</blockquote>");
      inBlockquote = false;
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();

    if (line.startsWith("## ")) {
      closeParagraph();
      closeBlockquote();
      out.push(`<h2>${escape(line.slice(3))}</h2>`);
      continue;
    }

    if (line.startsWith("> ")) {
      closeParagraph();
      if (!inBlockquote) {
        out.push("<blockquote>");
        inBlockquote = true;
      }
      out.push(`<p>${inline(line.slice(2))}</p>`);
      continue;
    }

    if (line === "") {
      closeParagraph();
      closeBlockquote();
      continue;
    }

    closeBlockquote();
    if (!inParagraph) {
      out.push("<p>");
      inParagraph = true;
    } else {
      out.push(" ");
    }
    out.push(inline(line));
  }

  closeParagraph();
  closeBlockquote();
  return out.join("");
}

function inline(s: string): string {
  return escape(s).replace(/\*(.+?)\*/g, "<em>$1</em>");
}

function escape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
