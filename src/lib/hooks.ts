import { useTranslation } from "react-i18next";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import type { FeatureFlags } from "@/config/features";
import type { SiteConfig } from "@/config/site";
import type { ContentManifest, ProfileEntry } from "@/content/types";
import type { AppLocale } from "./locales";
import { getProfile } from "./portfolio";

export interface LocalizedSite {
  locale: AppLocale;
  name: string;
  otherName: string;
  dir: "ltr" | "rtl";
  isRtl: boolean;
  site: SiteConfig;
}

export const useLocalizedSite = (): LocalizedSite => {
  const { locale, dir, isRtl } = useLocale();
  const { site } = usePortfolio();
  return {
    locale,
    name: site.localizedNames[locale],
    otherName: site.localizedNames[locale === "en" ? "fa" : "en"],
    dir,
    isRtl,
    site,
  };
};

export const useProfile = (): ProfileEntry => {
  const { locale } = useLocale();
  const { manifest } = usePortfolio();
  return getProfile(manifest, locale);
};

export const useCurrentLocale = (): AppLocale => useLocale().locale;
export const usePortfolioFeatures = (): FeatureFlags => usePortfolio().features;
export const usePortfolioManifest = (): ContentManifest => usePortfolio().manifest;

/** Synchronous helper for non-component label code. */
export const useAppTranslation = () => useTranslation();
