import i18next, { type i18n as I18nInstance } from "i18next";
import { initReactI18next } from "react-i18next";
import en from "../locales/en/translation.json";
import fa from "../locales/fa/translation.json";
import { LOCALES } from "./locales";
import type { AppLocale } from "./url";

export const createI18n = (locale: AppLocale): I18nInstance => {
  const instance = i18next.createInstance();
  void instance.use(initReactI18next).init({
    lng: locale,
    fallbackLng: "en",
    supportedLngs: [...LOCALES],
    resources: {
      en: { translation: en },
      fa: { translation: fa },
    },
    defaultNS: "translation",
    ns: ["translation"],
    interpolation: { escapeValue: false },
    initAsync: false,
    returnNull: false,
    react: { useSuspense: false },
  });
  return instance;
};

export const humanizeSlug = (slug: string): string =>
  slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
