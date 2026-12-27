import { ArrowLeft, CalendarDays, ExternalLink, FolderKanban, Layers } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { getOgImagePathForRoute, isOgCompatibleImage } from "@/config/og-images";
import { GithubIcon } from "@/components/common/BrandIcons";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { ProjectCard } from "@/components/content/ProjectCard";
import { MdxContent } from "@/components/mdx/MdxContent";
import { PageSeo } from "@/components/seo/Seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCategoryLabel, getProjectStatusLabel, getProjectTypeLabel } from "@/lib/labels";
import { findProjectBySlug, getProfile, getRelatedProjects } from "@/lib/portfolio";
import { breadcrumbJsonLd, graph, personJsonLd, projectJsonLd } from "@/lib/seo/jsonld";
import {
  absoluteAssetUrl,
  absoluteUrl,
  assetUrl,
  getBasePath,
  getSiteUrl,
  localizePath,
} from "@/lib/url";
import { formatDate } from "@/lib/dates";
import { NotFoundPage } from "@/features/not-found/NotFoundPage";

export const ProjectDetailPage = () => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { manifest, site, features } = usePortfolio();
  const { slug } = useParams<{ slug: string }>();
  const project = slug ? findProjectBySlug(manifest, locale, slug) : null;
  if (!project) return <NotFoundPage />;

  const name = site.localizedNames[locale];
  const profile = getProfile(manifest, locale);
  const homePath = localizePath(locale, "/");
  const projectsPath = localizePath(locale, "/projects/");
  const projectPath = localizePath(locale, `/projects/${project.slug}/`);
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();
  const person = personJsonLd(site, manifest, profile, locale, siteUrl, basePath);
  const related = getRelatedProjects(manifest, project, locale, 3);
  const started = formatDate(project.startedAt, locale, { month: "long" });
  const completed = formatDate(project.completedAt, locale, { month: "long" });
  const categoryName = getCategoryLabel(t, project.category);

  const breadcrumbs = breadcrumbJsonLd(
    [
      { name: t("nav.home"), path: homePath },
      { name: t("projects.title"), path: projectsPath },
      { name: project.title, path: projectPath },
    ],
    siteUrl,
    basePath,
  );
  const shareImagePath = isOgCompatibleImage(project.cover)
    ? project.cover
    : getOgImagePathForRoute(projectPath, locale);
  const workNode = projectJsonLd({
    title: project.title,
    description: project.description,
    absoluteUrl: absoluteUrl(projectPath, siteUrl, basePath),
    author: person,
    technologies: project.technologies,
    startedAt: project.startedAt,
    completedAt: project.completedAt,
    repository: project.repository,
    demo: project.demo,
    absoluteImageUrl: shareImagePath ? absoluteAssetUrl(shareImagePath, siteUrl, basePath) : null,
    locale,
  });

  return (
    <>
      <PageSeo
        title={project.seo.title ?? `${project.title} — ${name}`}
        description={project.seo.description ?? project.description}
        path={projectPath}
        type="article"
        publishedTime={project.startedAt}
        modifiedTime={project.completedAt ?? project.startedAt}
        authorName={name}
        articleSection={categoryName}
        articleTags={project.technologies}
        imageUrl={project.cover ?? undefined}
        imageAlt={project.title}
        noindex={project.seo.noindex}
        jsonLd={graph(person, workNode, breadcrumbs)}
      />

      <section className="relative isolate overflow-hidden border-b border-border bg-muted/25">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -end-24 -top-24 -z-10 size-80 rounded-full border border-primary/10 bg-accent/30 blur-2xl"
        />
        <div className="shell py-8 sm:py-11 lg:py-14">
          <Breadcrumbs
            items={[
              { label: t("nav.home"), href: homePath },
              { label: t("projects.title"), href: projectsPath },
              { label: project.title },
            ]}
            className="mb-6"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{categoryName}</Badge>
            <Badge variant="outline">{getProjectStatusLabel(t, project.status)}</Badge>
            {project.projectType && (
              <Badge variant="outline">{getProjectTypeLabel(t, project.projectType)}</Badge>
            )}
            {project.featured && <Badge>{t("projects.featured")}</Badge>}
          </div>
          <h1 className="page-title mt-4 max-w-4xl">{project.title}</h1>
          <p className="lede mt-4 max-w-[64ch] text-pretty">{project.description}</p>

          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
            {started && (
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="size-4 text-primary" aria-hidden="true" />
                {completed ? t("common.dateRange", { start: started, end: completed }) : started}
              </span>
            )}
            {project.technologies.length > 0 && (
              <span className="inline-flex items-center gap-2">
                <Layers className="size-4 text-primary" aria-hidden="true" />
                {project.technologies.slice(0, 4).join(" · ")}
              </span>
            )}
          </div>

          {(project.repository || project.demo) && (
            <div className="mt-6 flex flex-wrap gap-3">
              {project.repository && (
                <Button asChild variant="outline" className="rounded-full">
                  <a href={project.repository} target="_blank" rel="noopener noreferrer">
                    <GithubIcon aria-hidden="true" />
                    {t("projects.repository")}
                  </a>
                </Button>
              )}
              {project.demo && (
                <Button asChild className="rounded-full">
                  <a href={project.demo} target="_blank" rel="noopener noreferrer">
                    {t("projects.demo")}
                    <ExternalLink aria-hidden="true" />
                  </a>
                </Button>
              )}
            </div>
          )}
        </div>
      </section>

      {project.cover && (
        <div className="shell -mt-2 pt-8 sm:pt-10">
          <div className="overflow-hidden rounded-[calc(var(--radius)+8px)] border border-border bg-card p-1.5 shadow-[var(--elevated-shadow)]">
            <img
              src={assetUrl(project.cover)}
              alt={project.title}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="aspect-[16/8] w-full rounded-[calc(var(--radius)+4px)] object-cover"
            />
          </div>
        </div>
      )}

      <section className="section">
        <div className="shell grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:gap-12">
          <div className="min-w-0 max-w-[76ch]">
            <MdxContent moduleKey={project.moduleKey} assetBase={project.assetBase} />
            <div className="mt-10 border-t border-border pt-6">
              <Link
                to={projectsPath}
                className="group inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-semibold text-primary hover:text-primary-hover"
              >
                <ArrowLeft
                  className="size-4 transition-transform group-hover:-translate-x-0.5 rtl:rotate-180 rtl:group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
                {t("projects.backToProjects")}
              </Link>
            </div>
          </div>

          <aside className="lg:sticky lg:top-28" aria-label={t("projects.title")}>
            <div className="bento-card p-5">
              <p className="meta-label">{t("projects.category")}</p>
              <p className="mt-1.5 text-sm font-semibold text-foreground">{categoryName}</p>

              <p className="meta-label mt-5">{t("projects.status")}</p>
              <p className="mt-1.5 text-sm font-medium text-foreground">
                {getProjectStatusLabel(t, project.status)}
              </p>

              {project.projectType && (
                <>
                  <p className="meta-label mt-5">{t("projects.projectType")}</p>
                  <p className="mt-1.5 text-sm font-medium text-foreground">
                    {getProjectTypeLabel(t, project.projectType)}
                  </p>
                </>
              )}

              {project.technologies.length > 0 && (
                <>
                  <p className="meta-label mt-5">{t("projects.technologies")}</p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {project.technologies.map((technology) => (
                      <li key={technology}>
                        <Badge variant="outline" className="font-mono font-medium">
                          {technology}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {(project.repository || project.demo) && (
                <div className="mt-5 flex flex-col gap-2 border-t border-border pt-4">
                  {project.repository && (
                    <a
                      href={project.repository}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center justify-between gap-2 rounded-sm text-sm font-medium text-primary hover:underline hover:underline-offset-4"
                    >
                      {t("projects.repository")}
                      <GithubIcon className="size-4" aria-hidden="true" />
                    </a>
                  )}
                  {project.demo && (
                    <a
                      href={project.demo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center justify-between gap-2 rounded-sm text-sm font-medium text-primary hover:underline hover:underline-offset-4"
                    >
                      {t("projects.demo")}
                      <ExternalLink className="size-4" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}

              {project.github && (
                <div className="mt-5 border-t border-border pt-4" data-github-metadata="true">
                  <p className="meta-label">{t("projects.githubTitle")}</p>
                  {project.github.languages.length > 0 && (
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {t("projects.githubLanguages")}:
                      </span>{" "}
                      {project.github.languages.join(" · ")}
                    </p>
                  )}
                  {project.github.topics.length > 0 && (
                    <ul
                      className="mt-2 flex flex-wrap gap-1.5"
                      aria-label={t("projects.githubTopics")}
                    >
                      {project.github.topics.slice(0, 6).map((topic) => (
                        <li key={topic}>
                          <Badge variant="outline" className="font-mono text-[0.65rem] font-normal">
                            {topic}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                  {project.github.updatedAt && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      {t("projects.githubUpdated")}:{" "}
                      {formatDate(project.github.updatedAt.slice(0, 10), locale, { month: "long" })}
                    </p>
                  )}
                  <a
                    href={project.github.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-sm text-xs font-semibold text-primary hover:underline hover:underline-offset-4"
                  >
                    <GithubIcon className="size-3.5" aria-hidden="true" />
                    {t("projects.githubOpen")}
                  </a>
                </div>
              )}
            </div>
          </aside>
        </div>
      </section>

      {features.projects && related.length > 0 && (
        <section
          className="border-t border-border bg-card/35 py-14 sm:py-16"
          aria-labelledby="related-projects-title"
        >
          <div className="shell">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">{t("common.related")}</p>
                <h2 id="related-projects-title" className="section-title mt-2.5">
                  {t("projects.relatedTitle")}
                </h2>
              </div>
              <FolderKanban className="size-5 text-primary" aria-hidden="true" />
            </div>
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
                <ProjectCard key={item.id} project={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
};
