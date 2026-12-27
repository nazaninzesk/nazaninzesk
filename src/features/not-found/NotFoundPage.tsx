import { ArrowLeft, Compass, FolderKanban } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { PageSeo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { localizePath } from "@/lib/url";

export const NotFoundPage = () => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { site, features } = usePortfolio();
  const homePath = localizePath(locale, "/");
  const projectsPath = localizePath(locale, "/projects/");

  return (
    <>
      <PageSeo
        title={`${t("notFound.title")} | ${site.localizedNames[locale]}`}
        description={t("notFound.body")}
        path="/404/"
        noindex
      />
      <section className="relative isolate overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute end-[-6rem] top-[-4rem] -z-10 size-[24rem] rounded-full border border-primary/10 bg-accent/45 blur-2xl sm:size-[32rem]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[-8rem] start-[-6rem] -z-10 size-[22rem] rounded-full border border-border bg-muted/50"
        />
        <div className="shell flex min-h-[58vh] flex-col items-start justify-center py-16 sm:py-24">
          <p className="eyebrow">{t("notFound.eyebrow")}</p>
          <p
            aria-hidden="true"
            className="mt-6 font-display text-[clamp(5.5rem,18vw,11rem)] leading-[0.82] font-semibold tracking-[-0.055em] text-primary/75 select-none"
          >
            404
          </p>
          <h1 className="page-title mt-2 max-w-2xl">{t("notFound.title")}</h1>
          <p className="lede mt-4 max-w-xl">{t("notFound.body")}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild>
              <Link to={homePath}>
                <ArrowLeft className="rtl:rotate-180" aria-hidden="true" />
                {t("notFound.home")}
              </Link>
            </Button>
            {features.projects && (
              <Button asChild variant="outline">
                <Link to={projectsPath}>
                  <FolderKanban aria-hidden="true" />
                  {t("notFound.projects")}
                </Link>
              </Button>
            )}
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Compass className="size-3.5" aria-hidden="true" />
              {site.localizedNames[locale]}
            </span>
          </div>
        </div>
      </section>
    </>
  );
};
