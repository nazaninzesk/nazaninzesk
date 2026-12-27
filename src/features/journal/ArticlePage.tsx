import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Link2,
  NotebookPen,
  Share2,
  Tag,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { getOgImagePathForRoute, isOgCompatibleImage } from "@/config/og-images";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { ArticleCard } from "@/components/content/ArticleCard";
import { EntryCover } from "@/components/content/EntryCover";
import { TableOfContents } from "@/components/content/TableOfContents";
import { MdxContent } from "@/components/mdx/MdxContent";
import { PageSeo } from "@/components/seo/Seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/dates";
import { getCategoryLabel, getReadingTimeLabel, getTagLabel } from "@/lib/labels";
import {
  findJournalBySlug,
  getAdjacentArticles,
  getProfile,
  getRelatedArticles,
} from "@/lib/portfolio";
import {
  articleRoutePath,
  journalCategoryRoutePath,
  journalTagRoutePath,
} from "@/lib/routing/route-manifest";
import { articleJsonLd, breadcrumbJsonLd, graph, personJsonLd } from "@/lib/seo/jsonld";
import { absoluteAssetUrl, absoluteUrl, getBasePath, getSiteUrl, localizePath } from "@/lib/url";
import { NotFoundPage } from "@/features/not-found/NotFoundPage";

const ShareTools = ({ url, title }: { url: string; title: string }) => {
  const { t } = useTranslation();
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setStatus("idle"), 2200);
  };

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  return (
    <div className="flex flex-wrap items-center gap-2" data-share-tools="true">
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <Share2 className="size-3.5" aria-hidden="true" />
        {t("journal.share")}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={copy}
        className="h-8 rounded-full px-3 text-xs"
      >
        {status === "copied" ? (
          <Check className="size-3.5 text-primary" aria-hidden="true" />
        ) : (
          <Link2 className="size-3.5" aria-hidden="true" />
        )}
        {status === "copied" ? t("journal.copyLinkSuccess") : t("journal.copyLink")}
      </Button>
      <a
        href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${t("journal.shareOn")}: X (${t("common.opensNewTab")})`}
        className="inline-flex h-8 items-center rounded-full border border-border bg-card px-3 text-xs font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
      >
        X
      </a>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${t("journal.shareOn")}: LinkedIn (${t("common.opensNewTab")})`}
        className="inline-flex h-8 items-center rounded-full border border-border bg-card px-3 text-xs font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
      >
        LinkedIn
      </a>
      <span role="status" aria-live="polite" className="sr-only">
        {status === "copied"
          ? t("journal.copyLinkSuccess")
          : status === "error"
            ? t("journal.copyLinkError")
            : ""}
      </span>
      {status === "error" && (
        <span className="text-xs text-destructive">{t("journal.copyLinkError")}</span>
      )}
    </div>
  );
};

export const ArticlePage = () => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { manifest, site } = usePortfolio();
  const { slug } = useParams<{ slug: string }>();
  const article = slug ? findJournalBySlug(manifest, locale, slug) : null;
  if (!article) return <NotFoundPage />;

  const name = site.localizedNames[locale];
  const profile = getProfile(manifest, locale);
  const homePath = localizePath(locale, "/");
  const journalPath = localizePath(locale, "/journal/");
  const articlePath = articleRoutePath(locale, article.slug);
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();
  const pageUrl = absoluteUrl(articlePath, siteUrl, basePath);
  const published = formatDate(article.publishedAt, locale, { month: "long" });
  const updated =
    article.updatedAt && article.updatedAt !== article.publishedAt
      ? formatDate(article.updatedAt, locale, { month: "long" })
      : null;
  const categoryName = getCategoryLabel(t, article.category);
  const related = getRelatedArticles(manifest, article, locale, 3);
  const adjacent = getAdjacentArticles(manifest, article, locale);
  const person = personJsonLd(site, manifest, profile, locale, siteUrl, basePath);
  const breadcrumbs = breadcrumbJsonLd(
    [
      { name: t("nav.home"), path: homePath },
      { name: t("journal.title"), path: journalPath },
      { name: article.title, path: articlePath },
    ],
    siteUrl,
    basePath,
  );
  const shareImagePath = isOgCompatibleImage(article.cover)
    ? article.cover
    : getOgImagePathForRoute(articlePath, locale);
  const postingNode = articleJsonLd({
    title: article.title,
    description: article.description,
    absoluteUrl: pageUrl,
    author: person,
    publishedAt: article.publishedAt,
    updatedAt: article.updatedAt,
    section: categoryName,
    tags: article.tags.map((tag) => getTagLabel(t, tag)),
    absoluteImageUrl: shareImagePath ? absoluteAssetUrl(shareImagePath, siteUrl, basePath) : null,
    siteName: name,
    locale,
  });
  const hasToc = article.headings.length > 0;

  return (
    <>
      <PageSeo
        title={article.seo.title ?? `${article.title} — ${name}`}
        description={article.seo.description ?? article.description}
        path={articlePath}
        type="article"
        publishedTime={article.publishedAt}
        modifiedTime={article.updatedAt ?? article.publishedAt}
        authorName={name}
        articleSection={categoryName}
        articleTags={article.tags.map((tag) => getTagLabel(t, tag))}
        imageUrl={article.cover ?? undefined}
        imageAlt={article.title}
        noindex={article.seo.noindex}
        jsonLd={graph(person, postingNode, breadcrumbs)}
      />

      <article>
        <header className="relative isolate overflow-hidden border-b border-border bg-muted/20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -end-24 -top-24 -z-10 size-80 rounded-full border border-primary/10 bg-accent/30 blur-2xl"
          />
          <div className="shell max-w-5xl py-8 sm:py-11 lg:py-14">
            <Breadcrumbs
              items={[
                { label: t("nav.home"), href: homePath },
                { label: t("journal.title"), href: journalPath },
                { label: article.title },
              ]}
              className="mb-7"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={journalCategoryRoutePath(locale, article.category)}
                className="rounded-md focus-visible:outline-none"
              >
                <Badge
                  variant="secondary"
                  className="transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  {categoryName}
                </Badge>
              </Link>
              {article.featured && <Badge>{t("journal.featured")}</Badge>}
            </div>
            <h1 className="page-title mt-4 max-w-4xl text-balance">{article.title}</h1>
            <p className="lede mt-4 max-w-[66ch] text-pretty">
              {article.excerpt ?? article.description}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">
                {t("journal.writtenBy", { name })}
              </span>
              {published && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-4 text-primary" aria-hidden="true" />
                  <time dateTime={article.publishedAt}>{published}</time>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="size-4 text-primary" aria-hidden="true" />
                {getReadingTimeLabel(t, article.readingTime)}
              </span>
              {updated && (
                <span className="text-xs">
                  {t("journal.updated")}:{" "}
                  <time dateTime={article.updatedAt ?? undefined}>{updated}</time>
                </span>
              )}
            </div>

            <div className="mt-6 border-t border-border pt-5">
              <ShareTools url={pageUrl} title={article.title} />
            </div>
          </div>
        </header>

        {article.cover && (
          <div className="shell max-w-5xl pt-8">
            <EntryCover
              src={article.cover}
              alt={`${t("journal.coverAlt", { title: article.title })}`}
              fallbackIcon={NotebookPen}
              eager
              className="aspect-[16/8] rounded-[calc(var(--radius)+8px)] border border-border shadow-[var(--elevated-shadow)]"
            />
          </div>
        )}

        <div className="section pt-10 sm:pt-12">
          <div
            className={
              hasToc ? "shell grid gap-10 xl:grid-cols-[minmax(0,1fr)_14rem] xl:gap-12" : "shell"
            }
          >
            <div
              className={
                hasToc
                  ? "mx-auto min-w-0 w-full max-w-[72ch] xl:mx-0"
                  : "mx-auto min-w-0 w-full max-w-[72ch]"
              }
            >
              <MdxContent moduleKey={article.moduleKey} assetBase={article.assetBase} />

              {article.tags.length > 0 && (
                <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-border pt-6">
                  <span className="meta-label inline-flex items-center gap-1.5">
                    <Tag className="size-3.5 text-primary" aria-hidden="true" />
                    {t("journal.tags")}
                  </span>
                  <ul className="flex flex-wrap gap-1.5">
                    {article.tags.map((tag) => (
                      <li key={tag}>
                        <Link
                          to={journalTagRoutePath(locale, tag)}
                          className="inline-flex min-h-8 items-center rounded-md border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-accent-foreground"
                        >
                          #{getTagLabel(t, tag)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(adjacent.previous || adjacent.next) && (
                <nav
                  aria-label={t("journal.articleNav")}
                  className="mt-8 grid gap-4 border-t border-border pt-6 sm:grid-cols-2"
                >
                  {adjacent.previous ? (
                    <Link
                      to={articleRoutePath(locale, adjacent.previous.slug)}
                      className="group bento-card flex flex-col p-4 transition-colors hover:border-primary/35"
                    >
                      <span className="meta-label inline-flex items-center gap-1.5">
                        <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                        {t("journal.previousArticle")}
                      </span>
                      <span className="mt-1.5 font-display text-[1.05rem] leading-snug font-semibold text-foreground group-hover:text-primary">
                        {adjacent.previous.title}
                      </span>
                    </Link>
                  ) : (
                    <span aria-hidden="true" className="hidden sm:block" />
                  )}
                  {adjacent.next && (
                    <Link
                      to={articleRoutePath(locale, adjacent.next.slug)}
                      className="group bento-card flex flex-col p-4 text-end transition-colors hover:border-primary/35"
                    >
                      <span className="meta-label inline-flex items-center justify-end gap-1.5">
                        {t("journal.nextArticle")}
                        <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                      </span>
                      <span className="mt-1.5 font-display text-[1.05rem] leading-snug font-semibold text-foreground group-hover:text-primary">
                        {adjacent.next.title}
                      </span>
                    </Link>
                  )}
                </nav>
              )}

              <div className="mt-8">
                <Link
                  to={journalPath}
                  className="inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-semibold text-primary hover:text-primary-hover"
                >
                  <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
                  {t("journal.backToArticles")}
                </Link>
              </div>
            </div>

            {hasToc && (
              <aside className="hidden xl:block" aria-label={t("journal.toc")}>
                <div className="sticky top-28">
                  <TableOfContents headings={article.headings} />
                </div>
              </aside>
            )}
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section
          className="border-t border-border bg-card/35 py-14 sm:py-16"
          aria-labelledby="related-reading-title"
        >
          <div className="shell">
            <p className="eyebrow">{t("common.related")}</p>
            <h2 id="related-reading-title" className="section-title mt-2.5">
              {t("journal.relatedTitle")}
            </h2>
            <div
              className={
                related.length === 1
                  ? "mt-6 grid max-w-md gap-5"
                  : related.length === 2
                    ? "mt-6 grid max-w-4xl gap-5 md:grid-cols-2"
                    : "mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3"
              }
            >
              {related.map((item) => (
                <ArticleCard key={item.id} article={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
};
