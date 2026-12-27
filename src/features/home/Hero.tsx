import { ArrowRight, Download, FileText, FolderKanban, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { SocialLinks } from "@/components/common/SocialLinks";
import { Button } from "@/components/ui/button";
import { getConfiguredSocialLinks } from "@/config/social-links";
import { getAvailabilityLabel } from "@/lib/labels";
import { getProfile } from "@/lib/portfolio";
import { assetUrl, localizePath } from "@/lib/url";
import { cn } from "@/lib/utils";

const HERO_IMAGE_1100 = "/images/hero/hero-background-1100.webp";
const HERO_IMAGE_2000 = "/images/hero/hero-background-2000.webp";

export const Hero = () => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { site, brand, manifest, features } = usePortfolio();
  const profile = getProfile(manifest, locale);
  const socialLinks = getConfiguredSocialLinks(site);
  const isPlaceholderPortrait = site.portrait.mode === "placeholder";
  const portraitAlt =
    site.portrait.alt?.[locale]?.trim() ||
    (isPlaceholderPortrait ? t("home.portraitPlaceholderAlt") : undefined);
  const portraitActive = Boolean(brand.portrait.available && brand.portrait.url && portraitAlt);
  const portraitUrl = portraitActive && brand.portrait.url ? brand.portrait.url : null;
  const resumePdfActive = Boolean(
    site.resumePdf.enabled && brand.resumePdf.available && brand.resumePdf.url && features.resume,
  );
  const projectsPath = localizePath(locale, "/projects/");
  const resumePath = localizePath(locale, "/resume/");
  const name = site.localizedNames[locale];

  return (
    <section className="relative isolate overflow-hidden" aria-labelledby="hero-title">
      <div className="pointer-events-none absolute inset-0 -z-20" aria-hidden="true">
        <img
          src={assetUrl(HERO_IMAGE_2000)}
          srcSet={`${assetUrl(HERO_IMAGE_1100)} 1100w, ${assetUrl(HERO_IMAGE_2000)} 2000w`}
          sizes="100vw"
          alt=""
          width={2172}
          height={724}
          fetchPriority="high"
          decoding="async"
          className="hero-backdrop-img h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/15 via-background/45 to-background" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-background/25 to-transparent rtl:bg-gradient-to-l" />
      </div>

      <div
        className={cn(
          "shell grid items-center gap-10 pb-16 pt-10 sm:pb-20 sm:pt-14 lg:pb-24 lg:pt-20",
          portraitActive
            ? "lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-12"
            : "grid-cols-1",
        )}
      >
        <div className={cn(portraitActive ? "min-w-0" : "min-w-0 max-w-[48rem]")}>
          <div className="hero-rise" style={{ animationDelay: "40ms" }}>
            <p className="eyebrow">{profile.eyebrow}</p>
            <h1 id="hero-title" className="display-title hero-name mt-4">
              {name}
            </h1>
          </div>

          <div className="hero-rise" style={{ animationDelay: "140ms" }}>
            <p className="mt-5 font-heading text-[1.08rem] leading-snug font-semibold text-foreground sm:text-[1.22rem]">
              {profile.title}
            </p>
            {profile.headline && (
              <p className="mt-1.5 font-display text-[1.05rem] leading-snug text-muted-foreground sm:text-[1.15rem]">
                {profile.headline}
              </p>
            )}
            <p className="lede mt-4 max-w-[43rem] text-pretty">{profile.summary}</p>

            {profile.availability && (
              <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-card/85 px-3 py-1.5 text-xs font-semibold text-foreground shadow-xs">
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2 rounded-full",
                    profile.availability === "not-available" ? "bg-muted-foreground" : "bg-primary",
                  )}
                />
                {getAvailabilityLabel(t, profile.availability)}
              </p>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {features.projects && (
                <Button asChild size="lg" className="group rounded-full px-5">
                  <Link to={projectsPath}>
                    <FolderKanban aria-hidden="true" />
                    {t("home.viewWork")}
                    <ArrowRight
                      className="transition-transform duration-150 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </Button>
              )}
              {features.resume &&
                (resumePdfActive && brand.resumePdf.url ? (
                  <Button asChild variant="outline" size="lg" className="rounded-full px-5">
                    <a href={assetUrl(brand.resumePdf.url)} download>
                      <Download aria-hidden="true" />
                      {t("home.downloadResume")}
                    </a>
                  </Button>
                ) : (
                  <Button asChild variant="outline" size="lg" className="rounded-full px-5">
                    <Link to={resumePath}>
                      <FileText aria-hidden="true" />
                      {t("home.viewResume")}
                    </Link>
                  </Button>
                ))}
            </div>

            {socialLinks.length > 0 && <SocialLinks links={socialLinks} className="mt-7" />}
          </div>
        </div>

        {portraitActive && portraitUrl && portraitAlt && (
          <div
            className="hero-rise mx-auto w-full max-w-[23rem] lg:max-w-[25.5rem]"
            style={{ animationDelay: "220ms" }}
          >
            <div className="relative isolate">
              <div
                aria-hidden="true"
                className="absolute -end-8 top-16 -z-10 size-60 rounded-full bg-accent/80 blur-2xl sm:-end-12 sm:size-72"
              />
              <div
                aria-hidden="true"
                className="absolute -start-6 bottom-12 -z-10 size-32 rounded-full border border-primary/15 bg-card/50"
              />
              <div className="relative overflow-hidden rounded-t-[999px] rounded-b-[1.75rem] border border-border bg-card p-2 shadow-[var(--elevated-shadow)]">
                <div className="overflow-hidden rounded-t-[999px] rounded-b-[1.25rem] bg-accent/60">
                  <img
                    src={assetUrl(portraitUrl)}
                    alt={portraitAlt}
                    width={800}
                    height={1000}
                    fetchPriority="high"
                    decoding="async"
                    data-portrait-image="true"
                    data-portrait-mode={site.portrait.mode}
                    className="aspect-[4/5] w-full object-cover"
                  />
                </div>
              </div>
              <span className="absolute -start-2 top-10 inline-flex size-10 items-center justify-center rounded-full border border-primary/20 bg-card text-primary shadow-[var(--card-shadow)]">
                <Sparkles className="size-4" aria-hidden="true" />
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
