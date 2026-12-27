import { Check, ChevronDown, Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { i18nConfig } from "@/config/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LOCALES, type AppLocale } from "@/lib/locales";
import { getLanguageSwitchTarget } from "@/lib/routing/route-manifest";
import { localizePath } from "@/lib/url";
import { cn } from "@/lib/utils";

export interface LanguageSwitcherProps {
  variant?: "dropdown" | "inline";
  onNavigate?: () => void;
  className?: string;
}

export const LanguageSwitcher = ({
  variant = "dropdown",
  onNavigate,
  className,
}: LanguageSwitcherProps) => {
  const { t } = useTranslation();
  const { locale, dir } = useLocale();
  const { features, routes } = usePortfolio();
  const location = useLocation();

  if (!features.internationalization) return null;

  const hrefFor = (targetLocale: AppLocale): string => {
    if (targetLocale === locale) return location.pathname;
    return (
      getLanguageSwitchTarget(
        location.pathname,
        targetLocale,
        routes,
        i18nConfig.contentFallback,
      ) ?? localizePath(targetLocale, "/")
    );
  };

  const labelFor = (targetLocale: AppLocale): string =>
    t(targetLocale === "en" ? "nav.languageEn" : "nav.languageFa");

  if (variant === "inline") {
    return (
      <div
        role="group"
        aria-label={t("nav.languageSwitcherLabel")}
        className={cn(
          "grid grid-cols-2 gap-1 rounded-xl border border-border bg-muted/50 p-1",
          className,
        )}
      >
        {LOCALES.map((targetLocale) => {
          const active = targetLocale === locale;
          return (
            <Link
              key={targetLocale}
              to={hrefFor(targetLocale)}
              onClick={onNavigate}
              aria-current={active ? "true" : undefined}
              data-language-option={targetLocale}
              className={cn(
                "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors duration-150",
                active
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
              )}
            >
              {labelFor(targetLocale)}
              {active && <Check className="size-3.5 text-primary" aria-hidden="true" />}
            </Link>
          );
        })}
      </div>
    );
  }

  return (
    <DropdownMenu dir={dir}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-language-switcher="dropdown"
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-2.5 text-xs font-semibold text-foreground shadow-xs transition-colors duration-150 hover:bg-accent hover:text-accent-foreground",
            className,
          )}
        >
          <span className="sr-only">{t("nav.languageSwitcherLabel")}: </span>
          <Globe className="size-3.5 text-muted-foreground" aria-hidden="true" />
          <span>{locale === "en" ? "EN" : "فا"}</span>
          <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40 rounded-xl p-1.5">
        {LOCALES.map((targetLocale) => {
          const active = targetLocale === locale;
          return (
            <DropdownMenuItem key={targetLocale} asChild className="min-h-9 rounded-lg px-2.5">
              <Link
                to={hrefFor(targetLocale)}
                onSelect={onNavigate}
                aria-current={active ? "true" : undefined}
                data-language-option={targetLocale}
                className="flex w-full items-center justify-between gap-4"
              >
                <span>{labelFor(targetLocale)}</span>
                {active && <Check className="size-3.5 text-primary" aria-hidden="true" />}
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
