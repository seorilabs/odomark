import { formatMessage, mergeTranslationCatalogs, resolveSupportedLocale, type SupportedLocale, type TranslationCatalog, type TranslationDict } from "@seorilabs/product-core";

/** Web review runtime: `?lang=ko` overrides the browser language. */
export function detectDeviceLocale(): SupportedLocale {
  if (typeof window !== "undefined") {
    const query = new URLSearchParams(window.location.search).get("lang");
    if (query) return resolveSupportedLocale(query);
    if (typeof navigator !== "undefined" && navigator.language) return resolveSupportedLocale(navigator.language);
  }
  return "en";
}

const EMPTY = Object.fromEntries(
  ["en", "ko", "ja", "de", "fr", "es", "pt-BR", "it", "nl", "pl", "tr", "id", "vi", "zh-Hans", "zh-Hant"].map((l) => [l, {}]),
) as TranslationCatalog;

export function createAppTranslator(catalog: Partial<Record<SupportedLocale, TranslationDict>>, locale: SupportedLocale = detectDeviceLocale()) {
  const merged = mergeTranslationCatalogs(EMPTY, catalog);
  return (key: string, params?: Record<string, string | number>): string => formatMessage(merged, locale, key, params);
}
