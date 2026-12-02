#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const LOCALES_DIR = path.resolve("apps/mobile/src/i18n/locales");
const EXPECTED_LOCALES = [
  "en",
  "ko",
  "ja",
  "de",
  "fr",
  "es",
  "pt-BR",
  "it",
  "nl",
  "pl",
  "tr",
  "id",
  "vi",
  "zh-Hans",
  "zh-Hant",
];

function extractTokens(value) {
  return [...value.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();
}

// `<key>_one` holds the singular wording for languages that need it (see apps/mobile/src/i18n/index.ts).
// A locale may leave it out; when present it must use the same placeholders as `<key>`.
const PLURAL_SUFFIX = "_one";
const isVariant = (key) => key.endsWith(PLURAL_SUFFIX);
const baseOf = (key) => key.slice(0, -PLURAL_SUFFIX.length);

const enPath = path.join(LOCALES_DIR, "en.json");
const base = JSON.parse(fs.readFileSync(enPath, "utf8"));
const baseKeys = Object.keys(base).filter((k) => !isVariant(k)).sort();

for (const key of Object.keys(base).filter(isVariant)) {
  if (!(baseOf(key) in base)) {
    console.error(`[en] Variant without a base key: ${key}`);
    process.exitCode = 1;
  }
}

let errors = 0;

for (const locale of EXPECTED_LOCALES) {
  const filePath = path.join(LOCALES_DIR, `${locale}.json`);
  if (!fs.existsSync(filePath)) {
    console.error(`Missing locale file: ${filePath}`);
    errors += 1;
    continue;
  }

  const dict = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const keys = Object.keys(dict).sort();

  for (const key of baseKeys) {
    if (!(key in dict)) {
      console.error(`[${locale}] Missing key: ${key}`);
      errors += 1;
      continue;
    }
    if (typeof dict[key] !== "string" || dict[key].trim().length === 0) {
      console.error(`[${locale}] Empty translation for key: ${key}`);
      errors += 1;
      continue;
    }
    const baseTokens = extractTokens(base[key]);
    const locTokens = extractTokens(dict[key]);
    if (JSON.stringify(baseTokens) !== JSON.stringify(locTokens)) {
      console.error(
        `[${locale}] Placeholder mismatch for "${key}": expected ${JSON.stringify(baseTokens)}, got ${JSON.stringify(locTokens)}`,
      );
      errors += 1;
    }
  }

  for (const key of keys) {
    if (isVariant(key)) {
      if (!(baseOf(key) in base)) {
        console.error(`[${locale}] Variant without a base key: ${key}`);
        errors += 1;
      } else if (JSON.stringify(extractTokens(dict[key])) !== JSON.stringify(extractTokens(base[baseOf(key)]))) {
        console.error(`[${locale}] Placeholder mismatch for "${key}": expected ${JSON.stringify(extractTokens(base[baseOf(key)]))}`);
        errors += 1;
      }
      continue;
    }
    if (!(key in base)) {
      console.error(`[${locale}] Extra key not in en.json: ${key}`);
      errors += 1;
    }
  }
}

if (errors > 0 || process.exitCode) {
  console.error(`i18n check failed with ${errors} error(s).`);
  process.exit(1);
}

console.log(`i18n check passed (${EXPECTED_LOCALES.length} locales x ${baseKeys.length} keys).`);
