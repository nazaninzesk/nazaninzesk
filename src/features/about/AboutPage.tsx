import { ArrowRight, Briefcase, FolderKanban, Mail } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { MdxContent } from "@/components/mdx/MdxContent";
import { PageSeo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/button";
import { getPage, getProfile } from "@/lib/portfolio";
import { breadcrumbJsonLd, graph, personJsonLd } from "@/lib/seo/jsonld";
import { absoluteUrl, assetUrl, getBasePath, getSiteUrl, localizePath } from "@/lib/url";
import { cn } from "@/lib/utils";
import { NotFoundPage } from "@/features/not-found/NotFoundPage";

export const AboutPage = () => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { manifest, features, site, brand } = usePortfolio();
  const page = getPage(manifest, locale, "about");
  if (!page) return <NotFoundPage />;
  const profile = getProfile(manifest, locale);
  const name = site.localizedNames[locale];
  const aboutPath = localizePath(locale, "/about/");
  const homePath = localizePath(locale, "/");
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();
  const isPlaceholderPortrait = site.portrait.mode === "placeholder";
  const portraitAlt =
    site.portrait.alt?.[locale]?.trim() ||
    (isPlaceholderPortrait ? t("home.portraitPlaceholderAlt") : undefined);
  const portraitActive = Boolean(brand.portrait.available && brand.portrait.url && portraitAlt);
  const person = personJsonLd(site, manifest, profile, locale, siteUrl, basePath);
  const homeAbsolute = absoluteUrl(homePath, siteUrl, basePath);
  const profilePageNode = {
    "@type": "ProfilePage",
    url: absoluteUrl(aboutPath, siteUrl, basePath),
    name: `${page.title} — ${name}`,
    inLanguage: locale === "fa" ? "fa-IR" : "en",
    mainEntity: { "@id": `${homeAbsolute}#person` },
  };
  const breadcrumbs = breadcrumbJsonLd(
    [
      { name: t("nav.home"), path: homePath },
      { name: page.title, path: aboutPath },
    ],
    siteUrl,
    basePath,
  );

  const explore = [
    features.experience
      ? {
          id: "experience",
          label: t("about.experienceLink"),
          path: localizePath(locale, "/experience/"),
          icon: Briefcase,
        }
      : null,
    features.projects
      ? {
          id: "projects",
          label: t("about.projectsLink"),
          path: localizePath(locale, "/projects/"),
          icon: FolderKanban,
        }
      : null,
    features.contact
      ? {
          id: "contact",
          label: t("about.contactLink"),
          path: localizePath(locale, "/contact/"),
          icon: Mail,
        }
      : null,
  ].filter(
    (item): item is { id: string; label: string; path: string; icon: typeof Briefcase } =>
      item !== null,
  );

  return (
    <>
      <PageSeo
        title={page.seo.title ?? `${page.title} — ${name}`}
        description={page.seo.description ?? page.description}
        path={aboutPath}
        type="profile"
        modifiedTime={page.updatedAt}
        jsonLd={graph(person, profilePageNode, breadcrumbs)}
      />
      <PageHeader
        eyebrow={page.eyebrow ?? t("about.eyebrow")}
        title={page.title}
        description={page.description}
        breadcrumbs={[{ label: t("nav.home"), href: homePath }, { label: page.title }]}
      />

      <section className="section">
        <div className="shell">
          <div
            className={cn(
              "grid gap-10",
              portraitActive
                ? "lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:gap-14"
                : "grid-cols-1",
            )}
          >
            <div className="min-w-0 max-w-[72ch]">
              <MdxContent moduleKey={page.moduleKey} assetBase={page.assetBase} />
            </div>

            {portraitActive && brand.portrait.url && portraitAlt && (
              <aside className="order-first mx-auto w-full max-w-[16rem] lg:order-last lg:sticky lg:top-28">
                <div className="relative">
                  <div
                    aria-hidden="true"
                    className="absolute -end-5 top-10 -z-10 size-40 rounded-full bg-accent/70 blur-2xl"
                  />
                  <div className="overflow-hidden rounded-t-[999px] rounded-b-[1.4rem] border border-border bg-card p-1.5 shadow-[var(--card-shadow)]">
                    <div className="overflow-hidden rounded-t-[999px] rounded-b-[1rem] bg-accent/60">
                      <img
                        src={assetUrl(brand.portrait.url)}
                        alt={portraitAlt}
                        width={800}
                        height={1000}
                        loading="lazy"
                        decoding="async"
                        data-portrait-image="true"
                        data-portrait-mode={site.portrait.mode}
                        className="aspect-[4/5] w-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              </aside>
            )}
          </div>

          {explore.length > 0 && (
            <div className="mt-14 border-t border-border pt-8 sm:mt-16">
              <p className="eyebrow">{t("about.linksTitle")}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {explore.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Button key={item.id} asChild variant="outline" className="rounded-full">
                      <Link to={item.path}>
                        <Icon aria-hidden="true" />
                        {item.label}
                        <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
                      </Link>
                    </Button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
};
