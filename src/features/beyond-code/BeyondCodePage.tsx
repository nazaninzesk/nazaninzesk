import { useTranslation } from "react-i18next";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { MdxContent } from "@/components/mdx/MdxContent";
import { PageSeo } from "@/components/seo/Seo";
import { getPage } from "@/lib/portfolio";
import { breadcrumbJsonLd, graph } from "@/lib/seo/jsonld";
import { getBasePath, getSiteUrl, localizePath } from "@/lib/url";
import { NotFoundPage } from "@/features/not-found/NotFoundPage";

export const BeyondCodePage = () => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { manifest, site } = usePortfolio();
  const page = getPage(manifest, locale, "beyond-code");
  if (!page) return <NotFoundPage />;
  const name = site.localizedNames[locale];
  const homePath = localizePath(locale, "/");
  const pagePath = localizePath(locale, "/beyond-code/");
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();
  const breadcrumbs = breadcrumbJsonLd(
    [
      { name: t("nav.home"), path: homePath },
      { name: page.title, path: pagePath },
    ],
    siteUrl,
    basePath,
  );

  return (
    <>
      <PageSeo
        title={page.seo.title ?? `${page.title} — ${name}`}
        description={page.seo.description ?? page.description}
        path={pagePath}
        modifiedTime={page.updatedAt}
        jsonLd={graph(breadcrumbs)}
      />
      <PageHeader
        eyebrow={page.eyebrow ?? t("beyondCode.eyebrow")}
        title={page.title}
        description={page.description}
        breadcrumbs={[{ label: t("nav.home"), href: homePath }, { label: page.title }]}
      />
      <section className="section">
        <div className="shell">
          <MdxContent
            moduleKey={page.moduleKey}
            assetBase={page.assetBase}
            className="max-w-none"
          />
        </div>
      </section>
    </>
  );
};
