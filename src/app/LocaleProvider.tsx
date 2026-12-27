import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { useLocation } from "react-router";
import { localeDirection, localeToHtmlLang, type AppLocale } from "@/lib/locales";
import { createI18n } from "@/lib/i18n";
import { stripLocalePrefix } from "@/lib/url";

interface LocaleContextValue {
  locale: AppLocale;
  dir: "ltr" | "rtl";
  isRtl: boolean;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export const LocaleProvider = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const locale = useMemo(() => stripLocalePrefix(location.pathname).locale, [location.pathname]);
  const dir = localeDirection(locale);
  const i18n = useMemo(() => createI18n(locale), [locale]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = localeToHtmlLang(locale);
    document.documentElement.dir = dir;
  }, [locale, dir]);

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, dir, isRtl: dir === "rtl" }),
    [locale, dir],
  );

  return (
    <LocaleContext.Provider value={value}>
      <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
    </LocaleContext.Provider>
  );
};

export const useLocale = (): LocaleContextValue => {
  const context = useContext(LocaleContext);
  if (!context) throw new Error("useLocale must be used inside LocaleProvider");
  return context;
};
