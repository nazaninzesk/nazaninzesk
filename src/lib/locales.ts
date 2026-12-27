export const LOCALES = ["en", "fa"] as const;
export type AppLocale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: AppLocale = "en";

export const isLocale = (value: unknown): value is AppLocale => value === "en" || value === "fa";

export const otherLocale = (locale: AppLocale): AppLocale => (locale === "en" ? "fa" : "en");

export const localeToIntl = (locale: AppLocale): string => (locale === "fa" ? "fa-IR" : "en-US");
export const localeToOgLocale = (locale: AppLocale): string =>
  locale === "fa" ? "fa_IR" : "en_US";
export const localeToHtmlLang = (locale: AppLocale): string => (locale === "fa" ? "fa" : "en");
export const localeDirection = (locale: AppLocale): "ltr" | "rtl" =>
  locale === "fa" ? "rtl" : "ltr";
