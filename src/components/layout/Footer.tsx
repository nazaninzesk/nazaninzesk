import { Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useAmbientMotion } from "@/app/AmbientMotionProvider";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { BrandName } from "@/components/layout/BrandName";
import { SocialLinks } from "@/components/common/SocialLinks";
import { getConfiguredSocialLinks } from "@/config/social-links";
import { getVisibleFooterCareer, getVisibleFooterExplore } from "@/lib/navigation";
import { getJournalArticles } from "@/lib/portfolio";
import { assetUrl, localizePath } from "@/lib/url";
import { cn } from "@/lib/utils";

const footerLinkClass =
  "inline-flex min-h-9 items-center rounded-sm text-sm text-footer-muted transition-colors duration-150 hover:text-footer-foreground hover:underline hover:underline-offset-4";

export const Footer = () => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { checked, reducedMotion, toggle } = useAmbientMotion();
  const { site, features, manifest } = usePortfolio();
  const socialLinks = getConfiguredSocialLinks(site);
  const exploreLinks = getVisibleFooterExplore(locale, features, manifest);
  const careerLinks = getVisibleFooterCareer(locale, features);
  const name = site.localizedNames[locale];
  const hasRss =
    features.journal && features.journalRSS && getJournalArticles(manifest, locale).length > 0;
  const rssHref = assetUrl(locale === "fa" ? "/fa/rss.xml" : "/rss.xml");
  const year = new Date().getFullYear();

  return (
    <footer className="relative z-10 mt-auto border-t border-footer-border bg-footer text-footer-foreground">
      <div className="shell pt-12 pb-8 sm:pt-14">
        <div
          className={cn(
            "grid gap-x-10 gap-y-10 md:grid-cols-2",
            socialLinks.length > 0
              ? "lg:grid-cols-[1.55fr_0.85fr_0.85fr_1fr]"
              : "lg:grid-cols-[1.7fr_1fr_1fr]",
          )}
        >
          <div className="max-w-sm">
            <BrandName variant="footer" />
            <p className="mt-4 text-sm leading-relaxed text-footer-muted">{t("footer.intro")}</p>
          </div>

          {exploreLinks.length > 0 && (
            <nav aria-label={t("footer.explore")}>
              <h2 className="footer-heading">{t("footer.explore")}</h2>
              <ul className="mt-2 flex flex-col">
                {exploreLinks.map((item) => (
                  <li key={item.id}>
                    <Link to={item.href} className={footerLinkClass}>
                      {t(item.labelKey)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {careerLinks.length > 0 && (
            <nav aria-label={t("footer.career")}>
              <h2 className="footer-heading">{t("footer.career")}</h2>
              <ul className="mt-2 flex flex-col">
                {careerLinks.map((item) => (
                  <li key={item.id}>
                    <Link to={item.href} className={footerLinkClass}>
                      {t(item.labelKey)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {socialLinks.length > 0 && (
            <div>
              <h2 className="footer-heading">{t("footer.connect")}</h2>
              <SocialLinks links={socialLinks} variant="footer" className="mt-2" />
            </div>
          )}
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-footer-border pt-6 text-xs text-footer-muted sm:flex-row sm:items-center sm:justify-between">
          <p suppressHydrationWarning>{t("footer.rights", { year, name })}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <button
              type="button"
              role="switch"
              aria-checked={checked}
              disabled={reducedMotion}
              title={
                reducedMotion
                  ? t("footer.ambientMotionReduced")
                  : checked
                    ? t("footer.ambientMotionPause")
                    : t("footer.ambientMotionPlay")
              }
              onClick={toggle}
              data-ambient-toggle="true"
              className="inline-flex min-h-9 items-center gap-2 rounded-sm text-footer-muted transition-colors duration-150 hover:text-footer-foreground focus-visible:text-footer-foreground disabled:cursor-not-allowed disabled:opacity-70"
            >
              <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{t("footer.ambientMotion")}</span>
              <span
                aria-hidden="true"
                className={cn(
                  "relative inline-flex h-4 w-7 shrink-0 items-center rounded-full border transition-colors duration-150",
                  checked
                    ? "border-footer-accent/70 bg-footer-accent/25"
                    : "border-footer-muted/50 bg-transparent",
                )}
              >
                <span
                  className={cn(
                    "size-2.5 rounded-full bg-footer-accent shadow-xs transition-transform duration-150",
                    checked
                      ? "translate-x-4 rtl:-translate-x-4"
                      : "translate-x-0.5 rtl:-translate-x-0.5",
                  )}
                />
              </span>
            </button>
            <ul className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <li>
                <Link
                  to={localizePath(locale, "/privacy/")}
                  className="inline-flex min-h-9 items-center rounded-sm text-footer-muted transition-colors hover:text-footer-foreground hover:underline hover:underline-offset-4"
                >
                  {t("footer.privacy")}
                </Link>
              </li>
              {hasRss && (
                <li>
                  <a
                    href={rssHref}
                    className="inline-flex min-h-9 items-center rounded-sm text-footer-muted transition-colors hover:text-footer-foreground hover:underline hover:underline-offset-4"
                    data-footer-rss="true"
                  >
                    {t("footer.rss")}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
};
