import { FolderKanban, Search, SearchX, Sparkles } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { PageSeo } from "@/components/seo/Seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getSkillLevelLabel } from "@/lib/labels";
import {
  filterSkillCategories,
  findProjectByTranslationKey,
  getLocalizedText,
  getSkillCategories,
  getSkillCount,
} from "@/lib/portfolio";
import { projectRoutePath } from "@/lib/routing/route-manifest";
import { breadcrumbJsonLd, graph } from "@/lib/seo/jsonld";
import { getSkillIcon } from "@/lib/skill-icons";
import { getBasePath, getSiteUrl, localizePath } from "@/lib/url";

export const SkillsPage = () => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { manifest, site, features } = usePortfolio();
  const [searchParams, setSearchParams] = useSearchParams();
  const categories = getSkillCategories(manifest.skills, locale);
  const totalSkills = getSkillCount(manifest.skills);
  const showSearch = totalSkills >= 8;
  const rawCategory = searchParams.get("category") ?? "";
  const activeCategory = categories.some((category) => category.id === rawCategory)
    ? rawCategory
    : "";
  const query = searchParams.get("q") ?? "";

  const filtered = useMemo(
    () =>
      filterSkillCategories(manifest.skills, locale, {
        category: activeCategory || undefined,
        q: query,
      }),
    [manifest.skills, locale, activeCategory, query],
  );

  const name = site.localizedNames[locale];
  const homePath = localizePath(locale, "/");
  const pagePath = localizePath(locale, "/skills/");
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();
  const breadcrumbs = breadcrumbJsonLd(
    [
      { name: t("nav.home"), path: homePath },
      { name: t("skills.title"), path: pagePath },
    ],
    siteUrl,
    basePath,
  );

  const updateParam = (key: string, value: string) => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (!value) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );
  };

  return (
    <>
      <PageSeo
        title={`${t("skills.seoTitle")} — ${name}`}
        description={t("skills.seoDescription")}
        path={pagePath}
        jsonLd={graph(breadcrumbs)}
      />
      <PageHeader
        eyebrow={t("skills.eyebrow")}
        title={t("skills.title")}
        description={t("skills.description")}
        breadcrumbs={[{ label: t("nav.home"), href: homePath }, { label: t("skills.title") }]}
      />

      <section className="section">
        <div className="shell">
          {categories.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title={t("skills.emptyTitle")}
              body={t("skills.emptyBody")}
              action={
                features.resume ? (
                  <Button asChild>
                    <Link to={localizePath(locale, "/resume/")}>{t("common.viewResume")}</Link>
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              {(categories.length > 1 || showSearch) && (
                <div className="bento-card mb-9 p-4 sm:p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div
                      role="group"
                      aria-label={t("skills.filterLabel")}
                      className="flex flex-wrap gap-2"
                    >
                      <Button
                        type="button"
                        size="sm"
                        variant={activeCategory === "" ? "default" : "outline"}
                        aria-pressed={activeCategory === ""}
                        onClick={() => updateParam("category", "")}
                        className="rounded-full"
                      >
                        {t("skills.allCategories")}
                      </Button>
                      {categories.map((category) => (
                        <Button
                          key={category.id}
                          type="button"
                          size="sm"
                          variant={activeCategory === category.id ? "default" : "outline"}
                          aria-pressed={activeCategory === category.id}
                          onClick={() =>
                            updateParam(
                              "category",
                              activeCategory === category.id ? "" : category.id,
                            )
                          }
                          className="rounded-full"
                        >
                          {getLocalizedText(category.title, locale)}
                        </Button>
                      ))}
                    </div>
                    {showSearch && (
                      <div className="w-full lg:max-w-xs">
                        <label htmlFor="skill-search" className="meta-label">
                          {t("skills.searchLabel")}
                        </label>
                        <div className="relative mt-1.5">
                          <Search
                            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <Input
                            id="skill-search"
                            type="search"
                            value={query}
                            onChange={(event) => updateParam("q", event.target.value)}
                            placeholder={t("skills.searchPlaceholder")}
                            className="ps-9"
                            autoComplete="off"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {filtered.length === 0 ? (
                <EmptyState
                  icon={SearchX}
                  title={t("skills.noResultsTitle")}
                  body={t("skills.noResultsBody")}
                  action={
                    <Button
                      type="button"
                      onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}
                    >
                      {t("skills.allCategories")}
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-11">
                  {filtered.map((category) => {
                    const categoryTitle = getLocalizedText(category.title, locale);
                    const categoryDescription = getLocalizedText(category.description, locale);
                    return (
                      <section
                        key={category.id}
                        aria-labelledby={`skill-category-${category.id}`}
                        data-skill-category={category.id}
                      >
                        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                          <div>
                            <h2
                              id={`skill-category-${category.id}`}
                              className="section-title text-[1.55rem]"
                            >
                              {categoryTitle}
                            </h2>
                            {categoryDescription && (
                              <p className="mt-1.5 max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
                                {categoryDescription}
                              </p>
                            )}
                          </div>
                          <Badge variant="outline" className="font-normal">
                            {t("skills.categoryCount", { count: category.skills.length })}
                          </Badge>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                          {category.skills.map((skill) => {
                            const Icon = getSkillIcon(skill.icon);
                            const description = getLocalizedText(skill.description, locale);
                            const relatedProjects = skill.relatedProjects
                              .map((key) => findProjectByTranslationKey(manifest, locale, key))
                              .filter(
                                (project): project is NonNullable<typeof project> =>
                                  project !== null,
                              );
                            return (
                              <article
                                key={skill.name}
                                className="bento-card flex h-full flex-col p-5"
                                data-skill={skill.name}
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-accent text-accent-foreground">
                                    <Icon className="size-[1.15rem]" aria-hidden="true" />
                                  </span>
                                  {skill.level && (
                                    <Badge variant="secondary">
                                      {getSkillLevelLabel(t, skill.level)}
                                    </Badge>
                                  )}
                                </div>
                                <h3 className="card-title mt-4">{skill.name}</h3>
                                {description && (
                                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                                    {description}
                                  </p>
                                )}
                                {relatedProjects.length > 0 && (
                                  <div className="mt-auto border-t border-border pt-4">
                                    <p className="meta-label">{t("skills.relatedProjects")}</p>
                                    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
                                      {relatedProjects.map((project) => (
                                        <li key={project.id}>
                                          <Link
                                            to={projectRoutePath(locale, project.slug)}
                                            className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-primary hover:underline hover:underline-offset-4"
                                          >
                                            <FolderKanban className="size-3.5" aria-hidden="true" />
                                            {project.title}
                                          </Link>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                              </article>
                            );
                          })}
                        </div>
                      </section>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
};
