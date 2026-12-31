import { ArrowRight, BookOpen, CheckCircle2, Compass, GraduationCap, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { ArticleCard } from "@/components/content/ArticleCard";
import { ProjectCard } from "@/components/content/ProjectCard";
import { Reveal } from "@/components/common/Reveal";
import { PageSeo } from "@/components/seo/Seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getConfiguredSocialLinks } from "@/config/social-links";
import { formatDateRange } from "@/lib/dates";
import { getAvailabilityLabel } from "@/lib/labels";
import {
  getCoreSkills,
  getEducation,
  getExperience,
  getFeaturedProjects,
  getJournalArticles,
  getLocalizedText,
  getPage,
  getProfile,
  getSkillCategories,
} from "@/lib/portfolio";
import { graph, personJsonLd, webSiteJsonLd } from "@/lib/seo/jsonld";
import { getSkillIcon } from "@/lib/skill-icons";
import { getBasePath, getSiteUrl, localizePath } from "@/lib/url";
import { cn } from "@/lib/utils";
import { Hero } from "./Hero";

const SectionLink = ({ to, children }: { to: string; children: string }) => (
  <Link
    to={to}
    className="group inline-flex min-h-10 items-center gap-1.5 rounded-sm text-sm font-semibold text-primary transition-colors duration-150 hover:text-primary-hover"
  >
    {children}
    <ArrowRight
      className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
      aria-hidden="true"
    />
  </Link>
);

export const HomePage = () => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { manifest, features, site } = usePortfolio();
  const profile = getProfile(manifest, locale);
  const homePath = localizePath(locale, "/");
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();
  const socialLinks = getConfiguredSocialLinks(site);

  const featuredProjects = features.projects ? getFeaturedProjects(manifest, locale, 3) : [];
  const coreSkills = features.skills ? getCoreSkills(manifest.skills, locale).slice(0, 6) : [];
  const skillCategories = features.skills ? getSkillCategories(manifest.skills, locale) : [];
  const hasSkills = coreSkills.length > 0 && skillCategories.length > 0;
  const coreSkillNames = new Set(coreSkills.map((skill) => skill.name));
  const experienceEntries = features.experience ? getExperience(manifest, locale).slice(0, 3) : [];
  const educationEntries = features.education ? getEducation(manifest, locale).slice(0, 2) : [];
  const education = educationEntries[0] ?? null;
  const hasCareerCard = experienceEntries.length > 0;
  const hasEducationCard = education !== null;

  const articles = features.journal ? getJournalArticles(manifest, locale).slice(0, 3) : [];
  const beyondPage =
    features.beyondCode && getPage(manifest, locale, "beyond-code")
      ? getPage(manifest, locale, "beyond-code")
      : null;
  const aboutPage = features.about ? getPage(manifest, locale, "about") : null;

  return (
    <>
      <PageSeo
        title={t("home.seoTitle")}
        description={t("home.seoDescription")}
        path={homePath}
        type="website"
        jsonLd={graph(
          personJsonLd(site, manifest, profile, locale, siteUrl, basePath),
          webSiteJsonLd(site, locale, siteUrl, basePath),
        )}
      />

      <Hero />

      {features.projects && (
        <section className="section pt-10 sm:pt-12" aria-labelledby="selected-work-title">
          <div className="shell grid gap-7 lg:grid-cols-[0.8fr_2.2fr] lg:items-start lg:gap-10">
            <Reveal>
              <p className="eyebrow">{t("home.selectedWorkEyebrow")}</p>
              <h2 id="selected-work-title" className="section-title mt-3">
                {t("home.selectedWorkTitle")}
              </h2>
              <p className="mt-3 max-w-[34ch] text-sm leading-relaxed text-muted-foreground sm:text-[0.9375rem]">
                {t("home.selectedWorkIntro")}
              </p>
              <div className="mt-3">
                <SectionLink to={localizePath(locale, "/projects/")}>
                  {t("home.selectedWorkViewAll")}
                </SectionLink>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              {featuredProjects.length > 0 ? (
                <div
                  className={cn(
                    "grid gap-4",
                    featuredProjects.length === 1 && "max-w-md",
                    featuredProjects.length === 2 && "md:grid-cols-2",
                    featuredProjects.length >= 3 && "md:grid-cols-2 xl:grid-cols-3",
                  )}
                >
                  {featuredProjects.map((project) => (
                    <ProjectCard key={project.id} project={project} />
                  ))}
                </div>
              ) : (
                <div className="bento-card relative isolate overflow-hidden p-6 sm:p-8">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -end-16 -top-16 -z-10 size-52 rounded-full bg-accent/55 blur-2xl"
                  />
                  <div className="flex items-start gap-4">
                    <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-accent text-accent-foreground">
                      <Sparkles className="size-[1.1rem]" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-[1.35rem] leading-snug font-semibold tracking-[-0.015em] text-foreground sm:text-[1.5rem]">
                        {t("home.selectedWorkEmptyTitle")}
                      </h3>
                      <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-muted-foreground sm:text-[0.9375rem]">
                        {t("home.selectedWorkEmptyBody")}
                      </p>
                    </div>
                  </div>
                  <ul className="mt-6 grid gap-2.5 border-t border-border pt-5 sm:grid-cols-3">
                    {[
                      t("home.selectedWorkPoint1"),
                      t("home.selectedWorkPoint2"),
                      t("home.selectedWorkPoint3"),
                    ].map((label, index) => (
                      <li key={label} className="flex items-center gap-2.5 text-sm text-foreground">
                        <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-background font-mono text-[0.65rem] font-semibold text-primary">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        {label}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6">
                    <Button asChild variant="outline">
                      <Link to={localizePath(locale, "/projects/")}>
                        <CheckCircle2 aria-hidden="true" />
                        {t("home.selectedWorkCta")}
                      </Link>
                    </Button>
                  </div>
                </div>
              )}
            </Reveal>
          </div>
        </section>
      )}

      {features.about && aboutPage && (
        <section className="border-y border-border bg-card/40">
          <div className="shell grid gap-7 py-14 sm:py-16 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14 lg:py-20">
            <Reveal>
              <p className="eyebrow">{t("home.introEyebrow")}</p>
              <h2 className="section-title mt-3 max-w-[15ch]">{t("home.introTitle")}</h2>
            </Reveal>
            <Reveal delay={0.06}>
              <p className="lede max-w-[58ch] text-pretty">{profile.intro ?? profile.summary}</p>
              <div className="mt-5">
                <SectionLink to={localizePath(locale, "/about/")}>
                  {t("home.introMore")}
                </SectionLink>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {(hasSkills || hasCareerCard || hasEducationCard) && (
        <section className="section">
          <div className="shell space-y-4" data-home-sections="true">
            {hasSkills && (
              <Reveal>
                <article
                  className="bento-card relative isolate overflow-hidden p-5 sm:p-7"
                  data-home-section="skills"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -end-20 -top-24 -z-10 size-64 rounded-full bg-accent/60 blur-2xl"
                  />
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="eyebrow text-[0.65rem]">{t("home.skillsEyebrow")}</p>
                      <h2 className="section-title mt-2 text-[1.65rem] sm:text-[1.9rem]">
                        {t("home.skillsTitle")}
                      </h2>
                      <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-muted-foreground">
                        {t("home.skillsIntro")}
                      </p>
                    </div>
                    <div className="shrink-0">
                      <SectionLink to={localizePath(locale, "/skills/")}>
                        {t("home.skillsViewAll")}
                      </SectionLink>
                    </div>
                  </div>
                  <div className="mt-6 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                    {skillCategories.map((category) => (
                      <div
                        key={category.id}
                        className="rounded-2xl border border-border bg-background/65 p-4"
                        data-home-skill-category={category.id}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-heading text-sm leading-snug font-bold text-foreground">
                            {getLocalizedText(category.title, locale)}
                          </h3>
                          <span className="shrink-0 rounded-full border border-border bg-card px-2 py-0.5 font-mono text-[0.65rem] text-muted-foreground">
                            {category.skills.length}
                          </span>
                        </div>
                        <ul className="mt-3 flex flex-wrap gap-1.5">
                          {category.skills.map((skill) => {
                            const Icon = getSkillIcon(skill.icon);
                            const isCore = coreSkillNames.has(skill.name);
                            return (
                              <li
                                key={skill.name}
                                data-skill-chip={skill.name}
                                data-core-skill={isCore ? "true" : undefined}
                                className={cn(
                                  "inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs leading-tight font-medium",
                                  isCore
                                    ? "border-primary/40 bg-accent text-foreground shadow-xs"
                                    : "border-border bg-card/70 text-muted-foreground",
                                )}
                              >
                                <Icon
                                  className={cn(
                                    "size-3.5 shrink-0",
                                    isCore ? "text-primary" : "text-muted-foreground",
                                  )}
                                  aria-hidden="true"
                                />
                                <span>{skill.name}</span>
                                {isCore && (
                                  <span className="rounded-full bg-primary px-1.5 py-px text-[0.6rem] font-semibold text-primary-foreground">
                                    {t("home.skillsCoreBadge")}
                                  </span>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                </article>
              </Reveal>
            )}

            {(hasCareerCard || hasEducationCard) && (
              <div
                className={cn("grid gap-4", hasCareerCard && hasEducationCard && "lg:grid-cols-2")}
              >
                {hasCareerCard && (
                  <Reveal delay={0.04} className="h-full">
                    <article
                      className="bento-card flex h-full flex-col p-5 sm:p-6"
                      data-home-section="career"
                    >
                      <p className="eyebrow text-[0.65rem]">{t("home.careerEyebrow")}</p>
                      <h2 className="section-title mt-2 text-[1.55rem]">{t("home.careerTitle")}</h2>
                      <ol className="mt-5 flex flex-col">
                        {experienceEntries.map((entry, index) => {
                          const range = formatDateRange(
                            entry.startDate,
                            entry.endDate,
                            entry.current,
                            locale,
                            t("common.present"),
                          );
                          return (
                            <li
                              key={entry.id}
                              className={cn(
                                "relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 pb-4",
                                index === experienceEntries.length - 1 && "pb-0",
                              )}
                            >
                              <span className="relative flex w-4 justify-center">
                                {index < experienceEntries.length - 1 && (
                                  <span
                                    aria-hidden="true"
                                    className="absolute top-3 bottom-[-0.5rem] w-px bg-border"
                                  />
                                )}
                                <span className="relative mt-1.5 size-2.5 rounded-full border-2 border-card bg-primary" />
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                                  <h3 className="font-heading text-sm leading-snug font-bold text-foreground">
                                    {entry.position}
                                  </h3>
                                  {entry.current && (
                                    <Badge
                                      variant="success"
                                      className="px-1.5 py-0 text-[0.625rem]"
                                    >
                                      {t("common.current")}
                                    </Badge>
                                  )}
                                </div>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                  {entry.organization}
                                  {range ? ` · ${range}` : ""}
                                </p>
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                      <div className="mt-auto pt-5">
                        <SectionLink to={localizePath(locale, "/experience/")}>
                          {t("home.careerViewAll")}
                        </SectionLink>
                      </div>
                    </article>
                  </Reveal>
                )}

                {hasEducationCard && education && (
                  <Reveal delay={0.08} className="h-full">
                    <article
                      className="bento-card flex h-full flex-col p-5 sm:p-6"
                      data-home-section="education"
                    >
                      <p className="eyebrow text-[0.65rem]">{t("home.educationEyebrow")}</p>
                      <h2 className="section-title mt-2 text-[1.55rem]">
                        {t("home.educationTitle")}
                      </h2>
                      <div className="mt-5 flex flex-col gap-3">
                        {educationEntries.map((entry) => {
                          const range = formatDateRange(
                            entry.startDate,
                            entry.endDate,
                            entry.current,
                            locale,
                            t("common.present"),
                          );
                          return (
                            <div
                              key={entry.id}
                              className="rounded-xl border border-border bg-background/65 p-4"
                            >
                              <span className="inline-flex size-9 items-center justify-center rounded-lg border border-primary/15 bg-accent text-accent-foreground">
                                <GraduationCap className="size-4" aria-hidden="true" />
                              </span>
                              <h3 className="mt-3 font-heading text-sm leading-snug font-bold text-foreground">
                                {entry.degree}
                              </h3>
                              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                {entry.institution}
                                {entry.location ? ` · ${entry.location}` : ""}
                              </p>
                              {range && (
                                <p className="mt-2.5 inline-flex rounded-full border border-border bg-card px-2.5 py-0.5 font-mono text-[0.65rem] text-muted-foreground">
                                  {range}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-auto pt-5">
                        <SectionLink to={localizePath(locale, "/education/")}>
                          {t("home.educationViewAll")}
                        </SectionLink>
                      </div>
                    </article>
                  </Reveal>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {features.journal && articles.length > 0 && (
        <section className="border-y border-border bg-card/35" aria-labelledby="home-journal-title">
          <div className="shell grid gap-7 py-14 sm:py-16 lg:grid-cols-[0.72fr_2.28fr] lg:items-start lg:gap-8 lg:py-18">
            <Reveal>
              <p className="eyebrow">{t("home.journalEyebrow")}</p>
              <h2 id="home-journal-title" className="section-title mt-3">
                {t("home.journalTitle")}
              </h2>
              <p className="mt-3 max-w-[32ch] text-sm leading-relaxed text-muted-foreground">
                {t("home.journalIntro")}
              </p>
              <div className="mt-3">
                <SectionLink to={localizePath(locale, "/journal/")}>
                  {t("home.journalViewAll")}
                </SectionLink>
              </div>
            </Reveal>
            <Reveal delay={0.07}>
              <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
                {articles.map((article) => (
                  <ArticleCard key={article.id} article={article} variant="row" />
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {beyondPage && (
        <section className="section" aria-labelledby="home-beyond-title">
          <div className="shell">
            <Reveal>
              <div className="bento-card relative isolate flex flex-col gap-6 overflow-hidden p-7 sm:flex-row sm:items-center sm:justify-between sm:p-9">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -end-16 -top-16 -z-10 size-56 rounded-full bg-accent/60 blur-2xl"
                />
                <div className="max-w-2xl">
                  <p className="eyebrow">{t("home.beyondEyebrow")}</p>
                  <h2 id="home-beyond-title" className="section-title mt-2.5">
                    {t("home.beyondTitle")}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-[0.9375rem]">
                    {beyondPage.description || t("home.beyondIntro")}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="hidden size-12 items-center justify-center rounded-2xl border border-primary/20 bg-accent text-accent-foreground sm:inline-flex">
                    <Compass className="size-5" aria-hidden="true" />
                  </span>
                  <Button asChild variant="outline" className="rounded-full">
                    <Link to={localizePath(locale, "/beyond-code/")}>
                      <BookOpen aria-hidden="true" />
                      {t("home.beyondViewAll")}
                    </Link>
                  </Button>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {features.contact && (
        <section
          className={cn("section pt-0", !beyondPage && "border-t border-border pt-12")}
          aria-labelledby="home-contact-title"
        >
          <div className="shell">
            <Reveal>
              <div className="relative isolate overflow-hidden rounded-[calc(var(--radius)+10px)] border border-border bg-gradient-to-br from-card via-card to-accent/55 p-7 shadow-[var(--card-shadow)] sm:p-10 lg:p-12">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -end-20 -top-20 -z-10 size-72 rounded-full border border-primary/10 bg-background/40"
                />
                <div className="grid gap-7 lg:grid-cols-[1.15fr_0.85fr] lg:items-end lg:gap-12">
                  <div>
                    <p className="eyebrow">{t("home.contactEyebrow")}</p>
                    <h2
                      id="home-contact-title"
                      className="section-title mt-3 max-w-[18ch] text-[clamp(1.8rem,3vw,2.4rem)]"
                    >
                      {t("home.contactTitle")}
                    </h2>
                    <p className="lede mt-4 max-w-[54ch]">
                      {socialLinks.length > 0
                        ? t("home.contactBody")
                        : t("home.contactUnavailable")}
                    </p>
                    {profile.availability && (
                      <p className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-primary">
                        <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
                        {getAvailabilityLabel(t, profile.availability)}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3 lg:justify-end">
                    <Button asChild size="lg" className="rounded-full">
                      <Link to={localizePath(locale, "/contact/")}>
                        {t("home.contactCta")}
                        <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
                      </Link>
                    </Button>
                    {features.resume && (
                      <Button asChild variant="outline" size="lg" className="rounded-full">
                        <Link to={localizePath(locale, "/resume/")}>
                          {t("home.contactViewResume")}
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}
    </>
  );
};
