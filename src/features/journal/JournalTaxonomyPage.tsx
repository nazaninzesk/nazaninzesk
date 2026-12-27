import { ArrowLeft, NotebookPen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { ArticleCard } from "@/components/content/ArticleCard";
import { EmptyState } from "@/components/common/EmptyState";
import { PageSeo } from "@/components/seo/Seo";
import { getCategoryLabel, getTagLabel } from "@/lib/labels";
import { filterJournal, getJournalArticles } from "@/lib/portfolio";
import { journalCategoryRoutePath, journalTagRoutePath } from "@/lib/routing/route-manifest";
import { breadcrumbJsonLd, graph } from "@/lib/seo/jsonld";
import { getBasePath, getSiteUrl, localizePath } from "@/lib/url";
import { NotFoundPage } from "@/features/not-found/NotFoundPage";

export type JournalTaxonomyKind = "category" | "tag";

export const JournalTaxonomyPage = ({ kind }: { kind: JournalTaxonomyKind }) => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { manifest, site } = usePortfolio();
  const { slug } = useParams<{ slug: string }>();
  const articles = getJournalArticles(manifest, locale);
  const exists =
    Boolean(slug) &&
    (kind === "category"
      ? articles.some((article) => article.category === slug)
      : articles.some((article) => article.tags.includes(slug ?? "")));
  if (!slug || !exists) return <NotFoundPage />;

  const label = kind === "category" ? getCategoryLabel(t, slug) : getTagLabel(t, slug);
  const entries = filterJournal(articles, kind === "category" ? { category: slug } : { tag: slug });
  const pageTitle =
    kind === "category"
      ? t("journal.categoryPageTitle", { category: label })
      : t("journal.tagPageTitle", { tag: label });
  const pageDescription =
    kind === "category"
      ? t("journal.categoryPageDescription", { category: label })
      : t("journal.tagPageDescription", { tag: label });
  const name = site.localizedNames[locale];
  const homePath = localizePath(locale, "/");
  const journalPath = localizePath(locale, "/journal/");
  const pagePath =
    kind === "category"
      ? journalCategoryRoutePath(locale, slug)
      : journalTagRoutePath(locale, slug);
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();
  const breadcrumbs = breadcrumbJsonLd(
    [
      { name: t("nav.home"), path: homePath },
      { name: t("journal.title"), path: journalPath },
      { name: label, path: pagePath },
    ],
    siteUrl,
    basePath,
  );

  return (
    <>
      <PageSeo
        title={`${pageTitle} — ${name}`}
        description={pageDescription}
        path={pagePath}
        jsonLd={graph(breadcrumbs)}
      />
      <PageHeader
        eyebrow={kind === "category" ? t("journal.categoryFilter") : t("journal.tagFilter")}
        title={pageTitle}
        description={pageDescription}
        breadcrumbs={[
          { label: t("nav.home"), href: homePath },
          { label: t("journal.title"), href: journalPath },
          { label },
        ]}
      />
      <section className="section">
        <div className="shell">
          {entries.length === 0 ? (
            <EmptyState
              icon={NotebookPen}
              title={kind === "category" ? t("journal.noArticlesTitle") : t("journal.emptyTag")}
              body={kind === "category" ? t("journal.emptyCategory") : t("journal.emptyTag")}
              action={
                <Link
                  to={journalPath}
                  className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary hover:underline hover:underline-offset-4"
                >
                  <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
                  {t("journal.backToArticles")}
                </Link>
              }
            />
          ) : (
            <>
              <p className="mb-6 text-sm text-muted-foreground" aria-live="polite">
                {t("journal.filterResults", { count: entries.length })}
              </p>
              <div
                className={
                  entries.length === 1
                    ? "grid max-w-md gap-5"
                    : entries.length === 2
                      ? "grid max-w-4xl gap-5 md:grid-cols-2"
                      : "grid gap-5 md:grid-cols-2 xl:grid-cols-3"
                }
              >
                {entries.map((article) => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
              <div className="mt-10 border-t border-border pt-6">
                <Link
                  to={journalPath}
                  className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary hover:text-primary-hover"
                >
                  <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
                  {t("journal.backToArticles")}
                </Link>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
};
