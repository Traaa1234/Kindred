import { describe, it, expect } from "vitest";
import { validateResponse } from "@/lib/validate";
import type { Passage } from "@/lib/db";

const POOL: Passage[] = [
  {
    id: "S-001",
    tradition: "stoicism",
    author: "Marcus Aurelius",
    source: "Meditations 4.7",
    translator: "George Long",
    license: "public_domain",
    text_body:
      "Take away thy opinion, and then there is taken away the complaint, \"I have been harmed.\" Take away the complaint, \"I have been harmed,\" and the harm is taken away.",
    themes: ["perception"],
    contexts: ["workplace_conflict"],
    tone: "bracing"
  },
  {
    id: "B-002",
    tradition: "buddhism_theravada",
    author: "Buddha",
    source: "Dhammapada 5",
    translator: "F. Max Müller",
    license: "public_domain",
    text_body:
      "For hatred does not cease by hatred at any time: hatred ceases by love, this is an old rule.",
    themes: ["anger"],
    contexts: ["conflict"],
    tone: "gentle"
  },
  {
    id: "T-005",
    tradition: "confucianism",
    author: "Confucius",
    source: "Analects 15.24",
    translator: "James Legge",
    license: "public_domain",
    text_body:
      "Tsze-kung asked, saying, \"Is there one word which may serve as a rule of practice for all one's life?\" The Master said, \"Is not reciprocity such a word? What you do not want done to yourself, do not do to others.\"",
    themes: ["reciprocity"],
    contexts: ["conflict"],
    tone: "gentle"
  }
];

const VALID_RESPONSE = `## The Stoic anchor
> Take away thy opinion, and then there is taken away the complaint, "I have been harmed." Take away the complaint, "I have been harmed," and the harm is taken away.
*— Marcus Aurelius, Meditations 4.7*

The Stoic move is to notice that the sting lives in your judgment, not the event itself. Once you see that, kindness toward the other person stops costing you something — there's nothing left to defend.

## Resonance
> For hatred does not cease by hatred at any time: hatred ceases by love, this is an old rule.
*— Dhammapada 5*

The Buddhist framing is procedural: hatred is a fire that needs different fuel. Returning anger feeds the loop; offering kindness starves it.

## Another voice
> Tsze-kung asked, saying, "Is there one word which may serve as a rule of practice for all one's life?" The Master said, "Is not reciprocity such a word? What you do not want done to yourself, do not do to others."
*— Analects 15.24*

Confucius makes it concrete: the test of any response is whether you would want it done to you.

## What they agree on
All three say the same thing from three angles: the harm is in the loop, not the moment. Returning cruelty doubles it. The way out is to stop running the same algorithm back.

## One thing to do
Write the message you want to send. Don't send it. Re-read it tomorrow before you decide.

## A line to carry
The sting lives in my judgment of the moment, not the moment itself.
`;

describe("validateResponse", () => {
  it("accepts a well-formed response", () => {
    const r = validateResponse(VALID_RESPONSE, POOL);
    expect(r.ok).toBe(true);
    expect(r.usedPassageIds).toEqual(["S-001", "B-002", "T-005"]);
    expect(r.wordCount).toBeLessThanOrEqual(500);
    expect(r.traditions[0]).toBe("stoicism");
  });

  it("rejects when a section heading is missing", () => {
    const broken = VALID_RESPONSE.replace("## A line to carry", "## Whatever");
    const r = validateResponse(broken, POOL);
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/missing section heading/);
  });

  it("rejects fabricated quotes", () => {
    const broken = VALID_RESPONSE.replace(
      "Take away thy opinion",
      "Take away thy excellent opinion"
    );
    const r = validateResponse(broken, POOL);
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/quote not found verbatim/);
  });

  it("rejects forbidden phrases", () => {
    const broken = VALID_RESPONSE.replace(
      "The sting lives in my judgment",
      "Ancient wisdom shows that the sting lives in my judgment"
    );
    const r = validateResponse(broken, POOL);
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/forbidden phrase/i);
  });

  it("rejects when all three traditions are the same root", () => {
    const stoicPool: Passage[] = [
      POOL[0],
      { ...POOL[0], id: "S-002", source: "Meditations 5.20", text_body: "The impediment to action advances action. What stands in the way becomes the way." },
      { ...POOL[0], id: "S-003", source: "Meditations 6.6", text_body: "The best way of avenging thyself is not to become like the wrong-doer." }
    ];
    const md = VALID_RESPONSE
      .replace(
        "For hatred does not cease by hatred at any time: hatred ceases by love, this is an old rule.",
        "The impediment to action advances action. What stands in the way becomes the way."
      )
      .replace("*— Dhammapada 5*", "*— Marcus Aurelius, Meditations 5.20*")
      .replace(
        "Tsze-kung asked, saying, \"Is there one word which may serve as a rule of practice for all one's life?\" The Master said, \"Is not reciprocity such a word? What you do not want done to yourself, do not do to others.\"",
        "The best way of avenging thyself is not to become like the wrong-doer."
      )
      .replace("*— Analects 15.24*", "*— Marcus Aurelius, Meditations 6.6*");
    const r = validateResponse(md, stoicPool);
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/tradition diversity/);
  });

  it("rejects when over the word ceiling", () => {
    const padding = " word".repeat(600);
    const broken = VALID_RESPONSE + padding;
    const r = validateResponse(broken, POOL);
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/over word limit/);
  });

  it("rejects a 600-word response on the non-crisis path", () => {
    const padding = " word".repeat(400);
    const r = validateResponse(VALID_RESPONSE + padding, POOL, { crisis: false });
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/over word limit \(.+ > 525\)/);
  });

  it("accepts a 540-word response on the crisis path", () => {
    // Non-crisis ceiling is 525, crisis ceiling is 600. A response in between
    // should pass with the crisis flag but fail without it.
    const padding = " word".repeat(220);
    const crisisMd = `## Before anything else
Please call someone tonight. 988 is the US Suicide & Crisis Lifeline.

${VALID_RESPONSE}${padding}`;
    const r = validateResponse(crisisMd, POOL, { crisis: true });
    expect(r.ok).toBe(true);
  });

  it("requires '## Before anything else' when crisis flag is set", () => {
    const r = validateResponse(VALID_RESPONSE, POOL, { crisis: true });
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/Before anything else/);
  });

  it("accepts a crisis response with the safety block", () => {
    const crisis = `## Before anything else
What you're carrying is real and heavy. Please call someone you trust tonight, or 988 (US Suicide & Crisis Lifeline).

` + VALID_RESPONSE;
    const r = validateResponse(crisis, POOL, { crisis: true });
    expect(r.ok).toBe(true);
  });

  it("accepts blockquotes the model wrapped in straight quotes", () => {
    // The model sometimes wraps blockquote bodies in surrounding straight or
    // curly quotes even though the pool text doesn't include them. Strip-and-
    // match should still find the passage.
    const poolForTest: Passage[] = [
      {
        id: "X-1",
        tradition: "stoicism",
        author: "Marcus",
        source: "Med 1",
        translator: null,
        license: "public_domain",
        text_body: "The impediment to action advances action.",
        themes: ["obstacles"],
        contexts: ["conflict"],
        tone: "bracing"
      }
    ];
    const wrappedQuote = '> "The impediment to action advances action."';
    const curlyWrappedQuote = '> “The impediment to action advances action.”';
    const plainQuote = '> The impediment to action advances action.';

    // We need at least 3 blockquotes to pass the count check; all three should
    // resolve to X-1 regardless of how they're wrapped.
    const fakeMd =
      wrappedQuote + "\n\n" + curlyWrappedQuote + "\n\n" + plainQuote;
    const result = validateResponse(
      fakeMd + "\n## The Stoic anchor\n## Resonance\n## Another voice\n## What they agree on\n## One thing to do\n## A line to carry\n",
      poolForTest
    );
    expect(result.usedPassageIds).toEqual(["X-1", "X-1", "X-1"]);
  });
});
