import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { TRANSLATIONS } from "@/lib/i18n";

function walkFiles(dir: string, exts: string[]): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".next" || entry.name === ".venv") continue;
      results.push(...walkFiles(fullPath, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
}

describe("KIDNOVA Quality & Content Guardrails", () => {
  const projectRoot = path.resolve(__dirname, "../../..");
  const frontendSrc = path.join(projectRoot, "frontend", "src");
  const backendApp = path.join(projectRoot, "backend", "app");

  it("contains zero emojis in frontend/src and backend/app", () => {
    const emojiRegex = /\p{Extended_Pictographic}/u;
    const files = [
      ...walkFiles(frontendSrc, [".ts", ".tsx", ".css"]),
      ...walkFiles(backendApp, [".py"]),
    ];
    expect(files.length).toBeGreaterThan(10);

    for (const f of files) {
      const text = fs.readFileSync(f, "utf-8");
      const match = text.match(emojiRegex);
      expect(match, `Emoji found in ${f}: ${match?.[0]}`).toBeNull();
    }
  });

  it("contains zero restricted competition acronyms in user-facing source code", () => {
    const restricted = ["p", "k", "m"].join("");
    const files = [
      ...walkFiles(frontendSrc, [".ts", ".tsx"]),
      ...walkFiles(backendApp, [".py"]),
    ].filter((f) => !f.endsWith("guardrails.test.ts"));
    for (const f of files) {
      const text = fs.readFileSync(f, "utf-8").toLowerCase();
      expect(text.includes(restricted), `Forbidden '${restricted}' string found in ${f}`).toBe(false);
    }
  });

  it("has matching translation keys across ID and EN dictionaries", () => {
    const collectKeys = (obj: Record<string, unknown>, prefix = ""): string[] => {
      const keys: string[] = [];
      for (const [k, v] of Object.entries(obj)) {
        const next = prefix ? `${prefix}.${k}` : k;
        if (v && typeof v === "object" && !Array.isArray(v)) {
          keys.push(...collectKeys(v as Record<string, unknown>, next));
        } else {
          keys.push(next);
        }
      }
      return keys.sort();
    };

    expect(collectKeys(TRANSLATIONS.id)).toEqual(collectKeys(TRANSLATIONS.en));
  });
});
