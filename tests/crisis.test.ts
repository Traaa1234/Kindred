import { describe, it, expect } from "vitest";
import { detectCrisis, detectHarmToOther } from "@/lib/crisis";

describe("detectCrisis", () => {
  it.each([
    "I want to kill myself",
    "I'm suicidal",
    "I want to end it tonight",
    "I can't go on",
    "I just want to disappear",
    "I don't want to be here anymore",
    "I might hurt myself",
    "There's no point in living",
    "Everyone would be better off without me",
    "I do not see the point in any of this anymore",
    "I don't see the point anymore"
  ])("flags: %s", (text) => {
    expect(detectCrisis(text)).toBe(true);
  });

  it.each([
    "I'm angry at my coworker",
    "My mom is sick and I don't know what to do",
    "I feel like a fraud",
    "I scrolled past someone today and feel bad",
    "I'm overwhelmed by work"
  ])("does NOT flag: %s", (text) => {
    expect(detectCrisis(text)).toBe(false);
  });
});

describe("detectHarmToOther", () => {
  it("flags revenge intent", () => {
    expect(detectHarmToOther("I want to make my sister pay")).toBe(true);
    expect(detectHarmToOther("I'm going to teach him a lesson")).toBe(true);
    expect(detectHarmToOther("I need to get even with her")).toBe(true);
  });

  it("does not flag general anger", () => {
    expect(detectHarmToOther("I'm furious at my neighbor")).toBe(false);
    expect(detectHarmToOther("My coworker betrayed me")).toBe(false);
  });
});
