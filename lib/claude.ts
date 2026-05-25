import Anthropic from "@anthropic-ai/sdk";
import { getEnv } from "./env";

let cached: Anthropic | null = null;

export function getAnthropic(): Anthropic {
  if (cached) return cached;

  const key = getEnv("ANTHROPIC_API_KEY");
  if (!key && getEnv("KINDRED_MOCK") !== "1") {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Fill .env.local or set KINDRED_MOCK=1."
    );
  }

  cached = new Anthropic(key ? { apiKey: key } : {});
  return cached;
}

export const COMPOSE_MODEL =
  getEnv("KINDRED_COMPOSE_MODEL") ?? "claude-sonnet-4-6";

export const CLASSIFY_MODEL =
  getEnv("KINDRED_CLASSIFY_MODEL") ?? "claude-haiku-4-5-20251001";

export const COMPOSE_PROMPT_VERSION = "compose.v1";
