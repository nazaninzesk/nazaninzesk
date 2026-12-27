import type {
  BookEntry,
  CertificationEntry,
  ContentManifest,
  EducationEntry,
  ExperienceEntry,
  JournalEntry,
  PageEntry,
  ProfileEntry,
  ProjectEntry,
  SkillCatalog,
} from "../content/types";
import type { AppLocale } from "./url";
import type { SkillCatalogData } from "../content/schemas";
import { chunk } from "./utils";

type SkillCategory = SkillCatalogData["categories"][number];
type SkillItem = SkillCategory["skills"][number];

export const getProfile = (manifest: ContentManifest, locale: AppLocale): ProfileEntry => {
  const profile = manifest.profiles[locale] ?? manifest.profiles.en;
  if (!profile) {
    throw new Error("No published profile content found.");
  }
  return profile;
};

export const getPage = (
  manifest: ContentManifest,
  locale: AppLocale,
  slug: string,
): PageEntry | null =>
  manifest.pages.find((page) => page.locale === locale && page.slug === slug) ?? null;

export const sortProjects = (projects: readonly ProjectEntry[]): ProjectEntry[] =>
  [...projects].sort((a, b) => {
    const orderA = a.featuredOrder ?? Number.POSITIVE_INFINITY;
    const orderB = b.featuredOrder ?? Number.POSITIVE_INFINITY;
    if (orderA !== orderB) return orderA - orderB;
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    const dateA = a.completedAt ?? a.startedAt ?? "";
    const dateB = b.completedAt ?? b.startedAt ?? "";
    if (dateA !== dateB) return dateB.localeCompare(dateA);
    return a.title.localeCompare(b.title);
  });

export const getProjects = (manifest: ContentManifest, locale: AppLocale): ProjectEntry[] =>
  sortProjects(manifest.projects.filter((project) => project.locale === locale));

export const getFeaturedProjects = (
  manifest: ContentManifest,
  locale: AppLocale,
  limit = 3,
): ProjectEntry[] =>
  sortProjects(manifest.projects.filter((project) => project.locale === locale && project.featured))
    .sort((a, b) => {
      const orderA = a.featuredOrder ?? Number.POSITIVE_INFINITY;
      const orderB = b.featuredOrder ?? Number.POSITIVE_INFINITY;
      return orderA - orderB;
    })
    .slice(0, limit);

export const findProjectBySlug = (
  manifest: ContentManifest,
  locale: AppLocale,
  slug: string,
): ProjectEntry | null =>
  manifest.projects.find((project) => project.locale === locale && project.slug === slug) ?? null;

export const findProjectByTranslationKey = (
  manifest: ContentManifest,
  locale: AppLocale,
  translationKey: string,
): ProjectEntry | null =>
  manifest.projects.find(
    (project) => project.locale === locale && project.translationKey === translationKey,
  ) ?? null;

export const findProjectTranslation = (
  manifest: ContentManifest,
  project: ProjectEntry,
  locale: AppLocale,
): ProjectEntry | null =>
  manifest.projects.find(
    (candidate) =>
      candidate.locale === locale && candidate.translationKey === project.translationKey,
  ) ?? null;

export interface ProjectFilters {
  q?: string;
  category?: string;
  technology?: string;
  featuredOnly?: boolean;
}

const normalizeQuery = (value: string): string => value.trim().toLocaleLowerCase();

export const filterProjects = (
  projects: readonly ProjectEntry[],
  filters: ProjectFilters,
): ProjectEntry[] => {
  const query = normalizeQuery(filters.q ?? "");
  return projects.filter((project) => {
    if (filters.category && project.category !== filters.category) return false;
    if (filters.technology && !project.technologies.includes(filters.technology)) return false;
    if (filters.featuredOnly && !project.featured) return false;
    if (!query) return true;
    const haystack = [
      project.title,
      project.description,
      project.category,
      project.projectType ?? "",
      ...project.technologies,
    ]
      .join(" ")
      .toLocaleLowerCase();
    return haystack.includes(query);
  });
};

export const getProjectTechnologies = (projects: readonly ProjectEntry[]): string[] =>
  Array.from(new Set(projects.flatMap((project) => project.technologies))).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" }),
  );

export const getProjectCategories = (projects: readonly ProjectEntry[]): string[] =>
  Array.from(new Set(projects.map((project) => project.category))).sort((a, b) =>
    a.localeCompare(b),
  );

export const getRelatedProjects = (
  manifest: ContentManifest,
  current: ProjectEntry,
  locale: AppLocale,
  limit = 3,
): ProjectEntry[] => {
  const currentTech = new Set(current.technologies.map((tech) => tech.toLocaleLowerCase()));
  return sortProjects(
    manifest.projects.filter(
      (project) =>
        project.locale === locale &&
        !(project.slug === current.slug && project.translationKey === current.translationKey),
    ),
  )
    .map((project) => {
      const sharedTech = project.technologies.filter((tech) =>
        currentTech.has(tech.toLocaleLowerCase()),
      ).length;
      let score = sharedTech * 2;
      if (project.category === current.category) score += 3;
      if (project.projectType && project.projectType === current.projectType) score += 1;
      return { project, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.project.title.localeCompare(b.project.title))
    .slice(0, limit)
    .map((entry) => entry.project);
};

export const sortExperience = (entries: readonly ExperienceEntry[]): ExperienceEntry[] =>
  [...entries].sort((a, b) => {
    if (a.current !== b.current) return a.current ? -1 : 1;
    if (a.startDate !== b.startDate) return b.startDate.localeCompare(a.startDate);
    const endA = a.endDate ?? "9999-12";
    const endB = b.endDate ?? "9999-12";
    if (endA !== endB) return endB.localeCompare(endA);
    return a.organization.localeCompare(b.organization);
  });

export const getExperience = (manifest: ContentManifest, locale: AppLocale): ExperienceEntry[] =>
  sortExperience(manifest.experience.filter((entry) => entry.locale === locale));

export const sortEducation = (entries: readonly EducationEntry[]): EducationEntry[] =>
  [...entries].sort((a, b) => {
    if (a.current !== b.current) return a.current ? -1 : 1;
    if (a.startDate !== b.startDate) return b.startDate.localeCompare(a.startDate);
    const endA = a.endDate ?? "9999-12";
    const endB = b.endDate ?? "9999-12";
    return endB.localeCompare(endA) || a.institution.localeCompare(b.institution);
  });

export const getEducation = (manifest: ContentManifest, locale: AppLocale): EducationEntry[] =>
  sortEducation(manifest.education.filter((entry) => entry.locale === locale));

export const getCertifications = (
  manifest: ContentManifest,
  locale: AppLocale,
): CertificationEntry[] =>
  manifest.certifications
    .filter((entry) => entry.locale === locale)
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt) || a.name.localeCompare(b.name));

export const sortJournal = (entries: readonly JournalEntry[]): JournalEntry[] =>
  [...entries].sort((a, b) => {
    if (a.publishedAt !== b.publishedAt) return b.publishedAt.localeCompare(a.publishedAt);
    return a.title.localeCompare(b.title);
  });

export const getJournalArticles = (manifest: ContentManifest, locale: AppLocale): JournalEntry[] =>
  sortJournal(manifest.journal.filter((entry) => entry.locale === locale));

export const findJournalBySlug = (
  manifest: ContentManifest,
  locale: AppLocale,
  slug: string,
): JournalEntry | null =>
  manifest.journal.find((entry) => entry.locale === locale && entry.slug === slug) ?? null;

export const findJournalTranslation = (
  manifest: ContentManifest,
  article: JournalEntry,
  locale: AppLocale,
): JournalEntry | null =>
  manifest.journal.find(
    (candidate) =>
      candidate.locale === locale && candidate.translationKey === article.translationKey,
  ) ?? null;

export interface JournalFilters {
  q?: string;
  category?: string;
  tag?: string;
  featuredOnly?: boolean;
}

export const filterJournal = (
  entries: readonly JournalEntry[],
  filters: JournalFilters,
): JournalEntry[] => {
  const query = normalizeQuery(filters.q ?? "");
  return entries.filter((entry) => {
    if (filters.category && entry.category !== filters.category) return false;
    if (filters.tag && !entry.tags.includes(filters.tag)) return false;
    if (filters.featuredOnly && !entry.featured) return false;
    if (!query) return true;
    const haystack = [entry.title, entry.description, entry.excerpt, entry.category, ...entry.tags]
      .join(" ")
      .toLocaleLowerCase();
    return haystack.includes(query);
  });
};

export const getJournalCategories = (entries: readonly JournalEntry[]): string[] =>
  Array.from(new Set(entries.map((entry) => entry.category))).sort((a, b) => a.localeCompare(b));

export const getJournalTags = (entries: readonly JournalEntry[]): string[] =>
  Array.from(new Set(entries.flatMap((entry) => entry.tags))).sort((a, b) => a.localeCompare(b));

export const getRelatedArticles = (
  manifest: ContentManifest,
  current: JournalEntry,
  locale: AppLocale,
  limit = 3,
): JournalEntry[] => {
  const currentTags = new Set(current.tags);
  return sortJournal(manifest.journal.filter((entry) => entry.locale === locale))
    .filter((entry) => entry.slug !== current.slug)
    .map((entry) => {
      const sharedTags = entry.tags.filter((tag) => currentTags.has(tag)).length;
      const score = sharedTags * 2 + (entry.category === current.category ? 2 : 0);
      return { entry, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.entry.publishedAt.localeCompare(a.entry.publishedAt))
    .slice(0, limit)
    .map((item) => item.entry);
};

export const getAdjacentArticles = (
  manifest: ContentManifest,
  current: JournalEntry,
  locale: AppLocale,
): { previous: JournalEntry | null; next: JournalEntry | null } => {
  const ordered = sortJournal(manifest.journal.filter((entry) => entry.locale === locale));
  const index = ordered.findIndex((entry) => entry.slug === current.slug);
  if (index < 0) return { previous: null, next: null };
  return {
    previous: ordered[index + 1] ?? null,
    next: ordered[index - 1] ?? null,
  };
};

export const paginate = <T>(
  items: readonly T[],
  page: number,
  pageSize: number,
): { items: T[]; currentPage: number; totalPages: number; totalItems: number } => {
  const safeSize = Math.max(1, Math.floor(pageSize));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const requested = Number.isFinite(page) ? Math.floor(page) : 1;
  const currentPage = Math.min(Math.max(1, requested), totalPages);
  return {
    items: chunk(items, safeSize)[currentPage - 1] ?? [],
    currentPage,
    totalPages,
    totalItems,
  };
};

export const getBooks = (manifest: ContentManifest, locale: AppLocale): BookEntry[] => {
  const statusOrder: Record<BookEntry["status"], number> = {
    reading: 0,
    completed: 1,
    "want-to-read": 2,
    paused: 3,
  };
  return manifest.bookshelf
    .filter((book) => book.locale === locale)
    .sort((a, b) => {
      if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;
      if (a.status !== b.status) return statusOrder[a.status] - statusOrder[b.status];
      const dateA = a.completedAt ?? a.startedAt ?? "";
      const dateB = b.completedAt ?? b.startedAt ?? "";
      return dateB.localeCompare(dateA) || a.title.localeCompare(b.title);
    });
};

export const findBookBySlug = (
  manifest: ContentManifest,
  locale: AppLocale,
  slug: string,
): BookEntry | null =>
  manifest.bookshelf.find((book) => book.locale === locale && book.slug === slug) ?? null;

export interface BookFilters {
  status?: "all" | "favorites" | BookEntry["status"];
  genre?: string;
}

export const filterBooks = (books: readonly BookEntry[], filters: BookFilters): BookEntry[] =>
  books.filter((book) => {
    if (filters.status === "favorites" && !book.favorite) return false;
    if (filters.status && filters.status !== "all" && filters.status !== "favorites") {
      if (book.status !== filters.status) return false;
    }
    if (filters.genre && !book.genre.includes(filters.genre)) return false;
    return true;
  });

export const getBookGenres = (books: readonly BookEntry[]): string[] =>
  Array.from(new Set(books.flatMap((book) => book.genre))).sort((a, b) => a.localeCompare(b));

export const getRelatedArticlesForBook = (
  manifest: ContentManifest,
  book: BookEntry,
  locale: AppLocale,
): JournalEntry[] =>
  sortJournal(
    manifest.journal.filter(
      (article) =>
        article.locale === locale && book.relatedArticles.includes(article.translationKey),
    ),
  );

// Skills ---------------------------------------------------------------------

export const getSkillCategories = (catalog: SkillCatalog, _locale: AppLocale): SkillCategory[] =>
  catalog.categories
    .filter((category) => category.skills.length > 0)
    .map((category) => ({
      ...category,
      title: { ...category.title },
      description: localizedOrNull(category.description),
    }));

const localizedOrNull = (
  value: { en: string; fa: string } | null | undefined,
): { en: string; fa: string } | null => {
  if (!value) return null;
  return { en: value.en, fa: value.fa };
};

export const getLocalizedText = (
  value: { en: string; fa: string } | null | undefined,
  locale: AppLocale,
): string => {
  if (!value) return "";
  return value[locale] || value.en;
};

export const getCoreSkills = (catalog: SkillCatalog, _locale: AppLocale): SkillItem[] => {
  const all = catalog.categories.flatMap((category) => category.skills);
  const byName = new Map(all.map((skill) => [skill.name, skill]));
  const ordered: SkillItem[] = [];
  const seen = new Set<string>();
  for (const name of catalog.coreSkills) {
    const skill = byName.get(name);
    if (skill && !seen.has(name)) {
      ordered.push(skill);
      seen.add(name);
    }
  }
  if (ordered.length > 0) return ordered;
  return all.slice(0, 6);
};

export interface SkillFilters {
  category?: string;
  q?: string;
}

export const filterSkillCategories = (
  catalog: SkillCatalog,
  locale: AppLocale,
  filters: SkillFilters,
): SkillCategory[] => {
  const query = normalizeQuery(filters.q ?? "");
  const categories = getSkillCategories(catalog, locale);
  return categories
    .filter((category) => !filters.category || category.id === filters.category)
    .map((category) => ({
      ...category,
      skills: category.skills.filter((skill) => {
        if (!query) return true;
        const haystack = [skill.name, skill.description?.en ?? "", skill.description?.fa ?? ""]
          .join(" ")
          .toLocaleLowerCase();
        return haystack.includes(query);
      }),
    }))
    .filter((category) => category.skills.length > 0);
};

export const getAllSkills = (catalog: SkillCatalog): SkillItem[] =>
  catalog.categories.flatMap((category) => category.skills);

export const getSkillCount = (catalog: SkillCatalog): number =>
  catalog.categories.reduce((total, category) => total + category.skills.length, 0);

export const getSkillsByTranslationKey = (
  catalog: SkillCatalog,
  translationKey: string,
): SkillItem[] =>
  catalog.categories.flatMap((category) =>
    category.skills.filter((skill) => skill.relatedProjects.includes(translationKey)),
  );

// Career milestones ----------------------------------------------------------

export interface CareerMilestone {
  id: string;
  date: string;
  title: string;
  subtitle: string;
  kind: "experience" | "education" | "certification";
  current: boolean;
}

export const getCareerMilestones = (
  manifest: ContentManifest,
  locale: AppLocale,
  limit = 5,
): CareerMilestone[] => {
  const milestones: CareerMilestone[] = [
    ...getExperience(manifest, locale).map((entry) => ({
      id: `experience:${entry.id}`,
      date: entry.startDate,
      title: entry.position,
      subtitle: entry.organization,
      kind: "experience" as const,
      current: entry.current,
    })),
    ...getEducation(manifest, locale).map((entry) => ({
      id: `education:${entry.id}`,
      date: entry.startDate,
      title: entry.degree,
      subtitle: entry.institution,
      kind: "education" as const,
      current: entry.current,
    })),
    ...getCertifications(manifest, locale).map((entry) => ({
      id: `certification:${entry.id}`,
      date: entry.issuedAt,
      title: entry.name,
      subtitle: entry.issuer,
      kind: "certification" as const,
      current: false,
    })),
  ];
  return milestones
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) || b.current.toString().localeCompare(a.current.toString()),
    )
    .slice(0, limit);
};

export const getProjectByTranslationKey = findProjectByTranslationKey;
