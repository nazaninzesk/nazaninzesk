import { ChevronLeft, ChevronRight, NotebookPen, Search, SearchX, Star, X } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useSearchParams } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { ArticleCard } from "@/components/content/ArticleCard";
import { PageSeo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pagination, PaginationContent, PaginationItem } from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getCategoryLabel, getTagLabel } from "@/lib/labels";
import {
  filterJournal,
  getJournalArticles,
  getJournalCategories,
  getJournalTags,
  paginate,
} from "@/lib/portfolio";
import { breadcrumbJsonLd, graph } from "@/lib/seo/jsonld";
import { getBasePath, getSiteUrl, localizePath } from "@/lib/url";
import { cn } from "@/lib/utils";

type PageItem = number | "ellipsis";

const buildPageItems = (current: number, total: number): PageItem[] => {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = Array.from(new Set([1, total, current - 1, current, current + 1]))
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);
  const items: PageItem[] = [];
  pages.forEach((page, index) => {
    const previous = pages[index - 1];
    if (previous !== undefined && page - previous > 1) items.push("ellipsis");
    items.push(page);
  });
  return items;
};

export const JournalPage = () => {
  const { t } = useTranslation();
  const { locale, dir } = useLocale();
  const { manifest, features, site } = usePortfolio();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const articles = getJournalArticles(manifest, locale);
  const categories = getJournalCategories(articles);
  const tags = getJournalTags(articles);
  const showSearch = features.journalSearch;

  const rawCategory = searchParams.get("category") ?? "";
  const category = categories.includes(rawCategory) ? rawCategory : "";
  const rawTag = searchParams.get("tag") ?? "";
  const tag = tags.includes(rawTag) ? rawTag : "";
  const query = showSearch ? (searchParams.get("q") ?? "") : "";
  const featuredOnly = searchParams.get("featured") === "1";
  const pageParam = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const requestedPage = Number.isFinite(pageParam) ? pageParam : 1;

  const filtered = useMemo(
    () =>
      filterJournal(articles, {
        q: query,
        category: category || undefined,
        tag: tag || undefined,
        featuredOnly,
      }),
    [articles, query, category, tag, featuredOnly],
  );
  const pagination = paginate(filtered, requestedPage, site.journal.pageSize);
  const hasFilters = Boolean(query.trim() || category || tag || featuredOnly);

  const name = site.localizedNames[locale];
  const homePath = localizePath(locale, "/");
  const journalPath = localizePath(locale, "/journal/");
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();
  const breadcrumbs = breadcrumbJsonLd(
    [
      { name: t("nav.home"), path: homePath },
      { name: t("journal.title"), path: journalPath },
    ],
    siteUrl,
    basePath,
  );

  const updateFilter = (key: string, value: string, defaultValue = "") => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (!value || value === defaultValue) next.delete(key);
        else next.set(key, value);
        next.delete("page");
        return next;
      },
      { replace: true },
    );
  };

  const clearFilters = () => setSearchParams(new URLSearchParams(), { replace: true });

  const pageHref = (pageNumber: number): string => {
    const next = new URLSearchParams(searchParams);
    if (pageNumber <= 1) next.delete("page");
    else next.set("page", String(pageNumber));
    const queryString = next.toString();
    return `${location.pathname}${queryString ? `?${queryString}` : ""}`;
  };

  return (
    <>
      <PageSeo
        title={`${t("journal.seoTitle")} — ${name}`}
        description={t("journal.seoDescription")}
        path={journalPath}
        jsonLd={graph(breadcrumbs)}
      />
      <PageHeader
        eyebrow={t("journal.eyebrow")}
        title={t("journal.title")}
        description={t("journal.description")}
        breadcrumbs={[{ label: t("nav.home"), href: homePath }, { label: t("journal.title") }]}
      />

      <section className="section" aria-label={t("journal.title")}>
        <div className="shell">
          {articles.length === 0 ? (
            <EmptyState
              icon={NotebookPen}
              title={t("journal.noArticlesTitle")}
              body={t("journal.noArticlesBody")}
              action={
                <Button asChild variant="outline">
                  <Link to={homePath}>{t("site.goHome")}</Link>
                </Button>
              }
            />
          ) : (
            <>
              <form
                role="search"
                aria-label={t("journal.searchLabel")}
                onSubmit={(event) => event.preventDefault()}
                className="bento-card p-4 sm:p-5"
              >
                <div
                  className={cn(
                    "grid gap-4 lg:items-end",
                    showSearch
                      ? "lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
                      : "lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]",
                  )}
                >
                  {showSearch && (
                    <div>
                      <label htmlFor="journal-search" className="meta-label">
                        {t("journal.searchLabel")}
                      </label>
                      <div className="relative mt-1.5">
                        <Search
                          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <Input
                          id="journal-search"
                          type="search"
                          value={query}
                          onChange={(event) => updateFilter("q", event.target.value)}
                          placeholder={t("journal.searchPlaceholder")}
                          className="ps-9"
                          autoComplete="off"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <span className="meta-label">{t("journal.categoryFilter")}</span>
                    <Select
                      dir={dir}
                      value={category || "all"}
                      onValueChange={(value) =>
                        updateFilter("category", value === "all" ? "" : value, "all")
                      }
                    >
                      <SelectTrigger
                        className="mt-1.5 w-full"
                        aria-label={t("journal.categoryFilter")}
                      >
                        <SelectValue placeholder={t("journal.allCategories")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{t("journal.allCategories")}</SelectItem>
                        {categories.map((item) => (
                          <SelectItem key={item} value={item}>
                            {getCategoryLabel(t, item)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <span className="meta-label">{t("journal.tagFilter")}</span>
                    <Select
                      dir={dir}
                      value={tag || "all"}
                      onValueChange={(value) =>
                        updateFilter("tag", value === "all" ? "" : value, "all")
                      }
                    >
                      <SelectTrigger className="mt-1.5 w-full" aria-label={t("journal.tagFilter")}>
                        <SelectValue placeholder={t("journal.allTags")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{t("journal.allTags")}</SelectItem>
                        {tags.map((item) => (
                          <SelectItem key={item} value={item}>
                            {getTagLabel(t, item)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant={featuredOnly ? "default" : "outline"}
                      aria-pressed={featuredOnly}
                      onClick={() => updateFilter("featured", featuredOnly ? "" : "1")}
                      className="rounded-full"
                    >
                      <Star
                        className={cn("size-4", featuredOnly && "fill-current")}
                        aria-hidden="true"
                      />
                      {t("journal.featuredOnly")}
                    </Button>
                    {hasFilters && (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={clearFilters}
                        className="rounded-full"
                      >
                        <X aria-hidden="true" />
                        {t("journal.clearFilters")}
                      </Button>
                    )}
                  </div>
                </div>
                <p
                  className="mt-4 border-t border-border pt-3 text-xs font-medium text-muted-foreground"
                  aria-live="polite"
                >
                  {t("journal.filterResults", { count: filtered.length })}
                </p>
              </form>

              <div className="mt-8">
                {filtered.length === 0 ? (
                  <EmptyState
                    icon={SearchX}
                    title={t("journal.noMatchesTitle")}
                    body={t("journal.noMatchesBody")}
                    action={
                      <Button type="button" onClick={clearFilters}>
                        <X aria-hidden="true" />
                        {t("journal.clearFilters")}
                      </Button>
                    }
                  />
                ) : (
                  <>
                    <div
                      className={
                        pagination.items.length === 1
                          ? "grid max-w-md gap-5"
                          : pagination.items.length === 2
                            ? "grid max-w-4xl gap-5 md:grid-cols-2"
                            : "grid gap-5 md:grid-cols-2 xl:grid-cols-3"
                      }
                    >
                      {pagination.items.map((article) => (
                        <ArticleCard key={article.id} article={article} />
                      ))}
                    </div>

                    {pagination.totalPages > 1 && (
                      <Pagination aria-label={t("journal.paginationLabel")} className="mt-10">
                        <PaginationContent className="flex-wrap gap-1.5">
                          <PaginationItem>
                            {pagination.currentPage > 1 ? (
                              <Button asChild variant="outline" size="sm" className="rounded-full">
                                <Link to={pageHref(pagination.currentPage - 1)}>
                                  <ChevronLeft className="rtl:rotate-180" aria-hidden="true" />
                                  {t("journal.previousPage")}
                                </Link>
                              </Button>
                            ) : (
                              <Button variant="outline" size="sm" disabled className="rounded-full">
                                <ChevronLeft className="rtl:rotate-180" aria-hidden="true" />
                                {t("journal.previousPage")}
                              </Button>
                            )}
                          </PaginationItem>
                          {buildPageItems(pagination.currentPage, pagination.totalPages).map(
                            (item, index) =>
                              item === "ellipsis" ? (
                                <PaginationItem key={`ellipsis-${index}`}>
                                  <span
                                    className="inline-flex size-9 items-center justify-center text-sm text-muted-foreground"
                                    aria-hidden="true"
                                  >
                                    …
                                  </span>
                                </PaginationItem>
                              ) : (
                                <PaginationItem key={item}>
                                  <Button
                                    asChild
                                    variant={
                                      item === pagination.currentPage ? "default" : "outline"
                                    }
                                    size="icon-sm"
                                    className="rounded-full"
                                  >
                                    <Link
                                      to={pageHref(item)}
                                      aria-current={
                                        item === pagination.currentPage ? "page" : undefined
                                      }
                                      aria-label={`${t("journal.pageStatus", { current: item, total: pagination.totalPages })}`}
                                    >
                                      {item}
                                    </Link>
                                  </Button>
                                </PaginationItem>
                              ),
                          )}
                          <PaginationItem>
                            {pagination.currentPage < pagination.totalPages ? (
                              <Button asChild variant="outline" size="sm" className="rounded-full">
                                <Link to={pageHref(pagination.currentPage + 1)}>
                                  {t("journal.nextPage")}
                                  <ChevronRight className="rtl:rotate-180" aria-hidden="true" />
                                </Link>
                              </Button>
                            ) : (
                              <Button variant="outline" size="sm" disabled className="rounded-full">
                                {t("journal.nextPage")}
                                <ChevronRight className="rtl:rotate-180" aria-hidden="true" />
                              </Button>
                            )}
                          </PaginationItem>
                        </PaginationContent>
                      </Pagination>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
};
