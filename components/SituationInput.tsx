"use client";

import { useState, useRef, useEffect } from "react";
import { CategoryChips } from "./CategoryChips";

export function SituationInput({
  onSubmit,
  disabled
}: {
  onSubmit: (text: string) => void;
  disabled?: boolean;
}) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  function submit() {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSubmit(trimmed);
  }

  return (
    <div>
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder="What is weighing on you right now?"
        rows={4}
        disabled={disabled}
        className="w-full resize-none rounded-md border border-accent/30 bg-white/40 px-4 py-3 font-serif text-lg leading-relaxed text-ink placeholder:text-ink/40 focus:border-accent focus:outline-none disabled:opacity-50"
      />
      <CategoryChips
        onSelect={(text) => {
          setValue(text);
          // give state a tick before submitting
          setTimeout(() => onSubmit(text), 0);
        }}
        disabled={disabled}
      />
      <div className="mt-3 flex items-center justify-between">
        <p className="text-xs text-ink/50 font-sans">
          Enter to send. Shift+Enter for a new line.
        </p>
        <button
          type="button"
          onClick={submit}
          disabled={disabled || !value.trim()}
          className="rounded-md bg-accent px-4 py-1.5 text-sm font-sans text-parchment transition hover:bg-accent/90 disabled:opacity-40"
        >
          Reflect
        </button>
      </div>
    </div>
  );
}
