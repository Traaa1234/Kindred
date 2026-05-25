import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

let cachedFile: Record<string, string> | null = null;

function loadEnvFile(): Record<string, string> {
  if (cachedFile) return cachedFile;

  const result: Record<string, string> = {};
  const paths = [
    join(process.cwd(), ".env.local"),
    join(process.cwd(), ".env")
  ];

  for (const path of paths) {
    if (!existsSync(path)) continue;
    const content = readFileSync(path, "utf8");
    for (const raw of content.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      let value = line.slice(eq + 1).trim();
      // Strip surrounding quotes if present.
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      // First file wins (.env.local takes precedence over .env).
      if (!(key in result)) result[key] = value;
    }
  }

  cachedFile = result;
  return cachedFile;
}

/**
 * Read an env var, preferring a non-empty value from .env.local over the
 * process environment. Next.js's built-in .env loader does NOT override
 * existing process env values, which breaks when the parent process
 * exports the same name as an empty string (e.g. CI runners, parent
 * agents). This helper papers over that.
 */
export function getEnv(name: string): string | undefined {
  const procValue = process.env[name];
  if (procValue && procValue.length > 0) return procValue;

  const file = loadEnvFile();
  if (file[name] && file[name].length > 0) return file[name];

  return undefined;
}
