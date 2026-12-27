import { useTranslation } from "react-i18next";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { MdxContent } from "@/components/mdx/MdxContent";
import { PageSeo } from "@/components/seo/Seo";
import { formatDate } from "@/lib/dates";
import { getPage } from "@/lib/portfolio";
import { breadcrumbJsonLd, graph } from "@/lib/seo/jsonld";
import { getBasePath, getSiteUrl, localizePath } from "@/lib/url";
import { NotFoundPage } from "@/features/not-found/NotFoundPage";

export const PrivacyPage = () => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { manifest, site } = usePortfolio();
  const page = getPage(manifest, locale, "privacy");
  if (!page) return <NotFoundPage />;
  const name = site.localizedNames[locale];
  const homePath = localizePath(locale, "/");
  const privacyPath = localizePath(locale, "/privacy/");
  const updated = formatDate(page.updatedAt, locale, { month: "long" });
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();
  const breadcrumbs = breadcrumbJsonLd(
    [
      { name: t("nav.home"), path: homePath },
      { name: page.title, path: privacyPath },
    ],
    siteUrl,
    basePath,
  );

  return (
    <>
      <PageSeo
        title={page.seo.title ?? `${page.title} — ${name}`}
        description={page.seo.description ?? page.description}
        path={privacyPath}
        modifiedTime={page.updatedAt}
        jsonLd={graph(breadcrumbs)}
      />
      <PageHeader
        eyebrow={page.eyebrow ?? t("privacy.fallbackTitle")}
        title={page.title}
        description={page.description}
        breadcrumbs={[{ label: t("nav.home"), href: homePath }, { label: page.title }]}
      />
      <section className="section">
        <div className="shell">
          <div className="max-w-[72ch]">
            {updated && (
              <p className="mb-8 inline-flex rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                {t("privacy.updated", { date: updated })}
              </p>
            )}
            <MdxContent moduleKey={page.moduleKey} assetBase={page.assetBase} />
          </div>
        </div>
      </section>
    </>
  );
};
