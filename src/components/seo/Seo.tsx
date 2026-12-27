import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import type { AppLocale } from "@/lib/locales";
import { getJournalArticles } from "@/lib/portfolio";
import { getAlternateLinksForPath } from "@/lib/routing/route-manifest";
import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_TYPE,
  OG_IMAGE_WIDTH,
  getOgImagePathForRoute,
  isOgCompatibleImage,
  ogImageMimeType,
} from "@/config/og-images";
import {
  applySeoToDocument,
  buildSeoMeta,
  renderSeoHead,
  type JsonLdObject,
  type SeoImage,
  type SeoInput,
  type SeoMeta,
  type SeoType,
} from "@/lib/seo/metadata";
import { getBasePath, getSiteUrl } from "@/lib/url";

export interface HeadCollector {
  current: SeoMeta | null;
}

const HeadCollectorContext = createContext<HeadCollector | null>(null);

export const HeadCollectorProvider = ({
  collector,
  children,
}: {
  collector: HeadCollector;
  children: ReactNode;
}) => <HeadCollectorContext.Provider value={collector}>{children}</HeadCollectorContext.Provider>;

type SeoProps = Omit<SeoInput, "locale" | "siteName" | "siteUrl" | "basePath"> & {
  locale?: AppLocale;
};

export const Seo = ({ locale: localeProp, ...rest }: SeoProps) => {
  const { locale: currentLocale } = useLocale();
  const { site } = usePortfolio();
  const locale = localeProp ?? currentLocale;
  const meta = buildSeoMeta({
    ...rest,
    locale,
    siteName: site.localizedNames[locale],
    siteUrl: getSiteUrl(),
    basePath: getBasePath(),
  });
  const collector = useContext(HeadCollectorContext);
  if (collector) collector.current = meta;

  useEffect(() => {
    applySeoToDocument(meta);
  });

  return null;
};

export interface PageSeoProps {
  title: string;
  description: string;
  path: string;
  type?: SeoType;
  noindex?: boolean;
  /** Public asset path for Open Graph. Omit to use the configured default OG image. */
  imageUrl?: string | null;
  imageAlt?: string;
  publishedTime?: string | null;
  modifiedTime?: string | null;
  authorName?: string | null;
  articleSection?: string | null;
  articleTags?: string[];
  jsonLd?: JsonLdObject[];
}

export const PageSeo = ({
  title,
  description,
  path,
  type = "website",
  noindex = false,
  imageUrl,
  imageAlt,
  publishedTime,
  modifiedTime,
  authorName,
  articleSection,
  articleTags,
  jsonLd,
}: PageSeoProps) => {
  const { locale } = useLocale();
  const { site, brand, features, manifest, routes } = usePortfolio();
  const name = site.localizedNames[locale];
  const { t } = useTranslation();
  const alternates = getAlternateLinksForPath(path, routes);
  const hasArticles = features.journal && getJournalArticles(manifest, locale).length > 0;
  const rss =
    hasArticles && features.journalRSS
      ? { title: t("journal.rss"), href: locale === "fa" ? "/fa/rss.xml" : "/rss.xml" }
      : null;
  const rasterContentImage = isOgCompatibleImage(imageUrl) ? imageUrl : null;
  const routeOgImage = getOgImagePathForRoute(path, locale);
  const fallbackOgImage = brand.ogImage.available && brand.ogImage.url ? brand.ogImage.url : null;
  const image: SeoImage | null = rasterContentImage
    ? {
        url: rasterContentImage,
        alt: imageAlt ?? title,
        ...(ogImageMimeType(rasterContentImage)
          ? { type: ogImageMimeType(rasterContentImage) }
          : {}),
      }
    : routeOgImage
      ? {
          url: routeOgImage,
          alt: imageAlt ?? title,
          width: OG_IMAGE_WIDTH,
          height: OG_IMAGE_HEIGHT,
          type: OG_IMAGE_TYPE,
        }
      : fallbackOgImage
        ? {
            url: fallbackOgImage,
            alt: imageAlt ?? title,
            ...(ogImageMimeType(fallbackOgImage) ? { type: ogImageMimeType(fallbackOgImage) } : {}),
          }
        : null;

  return (
    <Seo
      title={title}
      description={description}
      path={path}
      type={type}
      noindex={noindex}
      image={image}
      alternates={alternates}
      publishedTime={publishedTime ?? null}
      modifiedTime={modifiedTime ?? null}
      authorName={authorName ?? name}
      articleSection={articleSection ?? null}
      articleTags={articleTags}
      jsonLd={jsonLd}
      rss={rss}
    />
  );
};

export { renderSeoHead };
