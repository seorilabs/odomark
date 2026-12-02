import { createAppTranslator, detectDeviceLocale } from "../platform/i18n";
import type { SupportedLocale, TranslationCatalog } from "@seorilabs/product-core";
import type { Translate } from "../state/format";

import en from "./locales/en.json";
import ko from "./locales/ko.json";
import ja from "./locales/ja.json";
import de from "./locales/de.json";
import fr from "./locales/fr.json";
import es from "./locales/es.json";
import ptBR from "./locales/pt-BR.json";
import it from "./locales/it.json";
import nl from "./locales/nl.json";
import pl from "./locales/pl.json";
import tr from "./locales/tr.json";
import id from "./locales/id.json";
import vi from "./locales/vi.json";
import zhHans from "./locales/zh-Hans.json";
import zhHant from "./locales/zh-Hant.json";

export const APP_TRANSLATIONS: TranslationCatalog = {
  en,
  ko,
  ja,
  de,
  fr,
  es,
  "pt-BR": ptBR,
  it,
  nl,
  pl,
  tr,
  id,
  vi,
  "zh-Hans": zhHans,
  "zh-Hant": zhHant,
};

/**
 * Which counts take the singular wording (`<key>_one`) in languages whose nouns change for one.
 * Integer CLDR "one" rules. Languages left out either don't inflect after numbers or use
 * number-neutral wording such as "Fill-ups: 3".
 */
const TAKES_SINGULAR: Partial<Record<SupportedLocale, (n: number) => boolean>> = {
  en: (n) => n === 1,
  de: (n) => n === 1,
  es: (n) => n === 1,
  it: (n) => n === 1,
  nl: (n) => n === 1,
  pl: (n) => n === 1,
  fr: (n) => n === 0 || n === 1,
  "pt-BR": (n) => n === 0 || n === 1,
};

/** Pass `count` to pick the singular wording where the locale has one. */
export function createTranslator(locale: SupportedLocale = detectDeviceLocale()): Translate {
  const translate = createAppTranslator(APP_TRANSLATIONS, locale);
  const own = APP_TRANSLATIONS[locale] ?? {};
  const takesSingular = TAKES_SINGULAR[locale];
  return (key, params) => {
    const count = params?.count;
    if (takesSingular && typeof count === "number" && takesSingular(count) && `${key}_one` in own) return translate(`${key}_one`, params);
    return translate(key, params);
  };
}

export { detectDeviceLocale };
