import { FolderKanban, Search, SearchX, Star, X } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { ProjectCard } from "@/components/content/ProjectCard";
import { PageSeo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getCategoryLabel } from "@/lib/labels";
import {
  filterProjects,
  getProjectCategories,
  getProjectTechnologies,
  getProjects,
} from "@/lib/portfolio";
import { breadcrumbJsonLd, graph } from "@/lib/seo/jsonld";
import { absoluteUrl, getBasePath, getSiteUrl, localizePath } from "@/lib/url";
import { cn } from "@/lib/utils";

export const ProjectsPage = () => {
  const { t } = useTranslation();
  const { locale, dir } = useLocale();
  const { manifest, features, site } = usePortfolio();
  const [searchParams, setSearchParams] = useSearchParams();
  const projects = getProjects(manifest, locale);
  const categories = getProjectCategories(projects);
  const technologies = getProjectTechnologies(projects);

  const rawCategory = searchParams.get("category") ?? "";
  const rawCategoryValue = categories.includes(rawCategory) ? rawCategory : "";
  const rawTechnology = searchParams.get("tech") ?? "";
  const technologyValue = technologies.includes(rawTechnology) ? rawTechnology : "";
  const query = searchParams.get("q") ?? "";
  const featuredOnly = searchParams.get("featured") === "1";

  const filtered = useMemo(
    () =>
      filterProjects(projects, {
        q: query,
        category: rawCategoryValue || undefined,
        technology: technologyValue || undefined,
        featuredOnly,
      }),
    [projects, query, rawCategoryValue, technologyValue, featuredOnly],
  );

  const hasActiveFilters = Boolean(
    query.trim() || rawCategoryValue || technologyValue || featuredOnly,
  );
  const name = site.localizedNames[locale];
  const homePath = localizePath(locale, "/");
  const projectsPath = localizePath(locale, "/projects/");
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();
  const breadcrumbs = breadcrumbJsonLd(
    [
      { name: t("nav.home"), path: homePath },
      { name: t("projects.title"), path: projectsPath },
    ],
    siteUrl,
    basePath,
  );
  const itemList =
    projects.length > 0
      ? {
          "@type": "ItemList",
          name: t("projects.title"),
          itemListElement: projects.map((project, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: project.title,
            url: absoluteUrl(localizePath(locale, `/projects/${project.slug}/`), siteUrl, basePath),
          })),
        }
      : null;

  const updateParam = (key: string, value: string, defaultValue = "") => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (!value || value === defaultValue) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  return (
    <>
      <PageSeo
        title={`${t("projects.seoTitle")} — ${name}`}
        description={t("projects.seoDescription")}
        path={projectsPath}
        jsonLd={graph(breadcrumbs, itemList)}
      />
      <PageHeader
        eyebrow={t("projects.eyebrow")}
        title={t("projects.title")}
        description={t("projects.description")}
        breadcrumbs={[{ label: t("nav.home"), href: homePath }, { label: t("projects.title") }]}
      />

      <section className="section" aria-label={t("projects.title")}>
        <div className="shell">
          {projects.length > 0 && (
            <form
              role="search"
              aria-label={t("projects.filtersAria")}
              onSubmit={(event) => event.preventDefault()}
              className="bento-card p-4 sm:p-5"
            >
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
                <div>
                  <label htmlFor="project-search" className="meta-label">
                    {t("projects.searchLabel")}
                  </label>
                  <div className="relative mt-1.5">
                    <Search
                      className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id="project-search"
                      type="search"
                      value={query}
                      onChange={(event) => updateParam("q", event.target.value)}
                      placeholder={t("projects.searchPlaceholder")}
                      className="ps-9"
                      autoComplete="off"
                    />
                  </div>
                </div>

                <div>
                  <span className="meta-label">{t("projects.categoryLabel")}</span>
                  <Select
                    dir={dir}
                    value={rawCategoryValue || "all"}
                    onValueChange={(value) =>
                      updateParam("category", value === "all" ? "" : value, "all")
                    }
                  >
                    <SelectTrigger
                      className="mt-1.5 w-full"
                      aria-label={t("projects.categoryLabel")}
                    >
                      <SelectValue placeholder={t("projects.allCategories")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("projects.allCategories")}</SelectItem>
                      {categories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {getCategoryLabel(t, category)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <span className="meta-label">{t("projects.technologyLabel")}</span>
                  <Select
                    dir={dir}
                    value={technologyValue || "all"}
                    onValueChange={(value) =>
                      updateParam("tech", value === "all" ? "" : value, "all")
                    }
                  >
                    <SelectTrigger
                      className="mt-1.5 w-full"
                      aria-label={t("projects.technologyLabel")}
                    >
                      <SelectValue placeholder={t("projects.allTechnologies")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("projects.allTechnologies")}</SelectItem>
                      {technologies.map((technology) => (
                        <SelectItem key={technology} value={technology}>
                          {technology}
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
                    onClick={() => updateParam("featured", featuredOnly ? "" : "1")}
                    className="rounded-full"
                  >
                    <Star
                      className={cn("size-4", featuredOnly && "fill-current")}
                      aria-hidden="true"
                    />
                    {t("projects.featuredOnly")}
                  </Button>
                  {hasActiveFilters && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={clearFilters}
                      className="rounded-full"
                    >
                      <X aria-hidden="true" />
                      {t("projects.clearFilters")}
                    </Button>
                  )}
                </div>
              </div>
              <p
                className="mt-4 border-t border-border pt-3 text-xs font-medium text-muted-foreground"
                aria-live="polite"
              >
                {t("projects.resultsCount", { count: filtered.length })}
              </p>
            </form>
          )}

          <div className="mt-7">
            {projects.length === 0 ? (
              <EmptyState
                icon={FolderKanban}
                title={t("projects.emptyTitle")}
                body={t("projects.emptyBody")}
                action={
                  features.resume ? (
                    <Button asChild>
                      <Link to={localizePath(locale, "/resume/")}>{t("common.viewResume")}</Link>
                    </Button>
                  ) : undefined
                }
                secondaryAction={
                  <Button asChild variant="outline">
                    <Link to={homePath}>{t("site.goHome")}</Link>
                  </Button>
                }
              />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title={t("projects.noMatchesTitle")}
                body={t("projects.noMatchesBody")}
                action={
                  <Button type="button" onClick={clearFilters}>
                    <X aria-hidden="true" />
                    {t("projects.clearFilters")}
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {filtered.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
};
