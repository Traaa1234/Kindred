"use client";

const CATEGORIES = [
  { key: "anger",      label: "anger" },
  { key: "grief",      label: "grief" },
  { key: "shame",      label: "shame" },
  { key: "envy",       label: "envy" },
  { key: "alienation", label: "alienation" },
  { key: "overwhelm",  label: "overwhelm" }
];

const CATEGORY_PROMPTS: Record<string, string> = {
  anger:      "I am angry at someone and can't let it go.",
  grief:      "I am carrying grief.",
  shame:      "I feel ashamed of something I did.",
  envy:       "I am envious of someone and don't like what it is doing to me.",
  alienation: "I feel disconnected from the people around me.",
  overwhelm:  "I am overwhelmed and don't know where to start."
};

export function CategoryChips({ onSelect, disabled }: { onSelect: (text: string) => void; disabled?: boolean }) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {CATEGORIES.map((c) => (
        <button
          key={c.key}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(CATEGORY_PROMPTS[c.key])}
          className="rounded-full border border-accent/40 bg-transparent px-4 py-1.5 text-sm font-sans text-ink/70 transition hover:border-accent hover:text-ink disabled:opacity-50"
        >
          {c.label}
        </button>
      ))}
    </div>
  );
}
