import type { AppLocale } from "../lib/url";
import type {
  BookData,
  CertificationData,
  EducationData,
  ExperienceData,
  JournalData,
  LocalizedText,
  PageData,
  ProfileData,
  ProjectData,
  SkillCatalogData,
} from "./schemas";

export { LOCALES } from "../lib/locales";
export type Locale = AppLocale;

export interface NormalizedSeo {
  title: string | null;
  description: string | null;
  noindex: boolean;
}

export interface Heading {
  id: string;
  text: string;
  level: 2 | 3;
}

export type ContentKind =
  "pages" | "projects" | "journal" | "bookshelf" | "experience" | "education" | "certifications";

export interface ContentSource {
  kind: ContentKind | "profile";
  locale: Locale;
  moduleKey: string;
  filePath: string;
  absoluteFilePath: string;
  relativeFilePath: string;
  body: string;
  data: Record<string, unknown>;
  draft: boolean;
  scheduled: boolean;
  published: boolean;
  slug: string;
  translationKey: string;
}

type PublishedEntry<T extends { seo?: unknown }, K extends ContentKind> = Omit<
  T,
  "draft" | "seo" | "slug" | "filePath"
> & {
  kind: K;
  id: string;
  slug: string;
  moduleKey: string;
  seo: NormalizedSeo;
  /** Public URL prefix for this entry's copied assets (always ends with "/"). */
  assetBase: string;
};

export type PageEntry = PublishedEntry<PageData, "pages">;
export type ProjectEntry = PublishedEntry<ProjectData, "projects"> & {
  github?: import("../lib/github").GithubRepoSummary;
};
export type ExperienceEntry = PublishedEntry<ExperienceData, "experience">;
export type EducationEntry = PublishedEntry<EducationData, "education">;
export type CertificationEntry = PublishedEntry<CertificationData, "certifications">;
export type BookEntry = PublishedEntry<BookData, "bookshelf">;
export type JournalEntry = PublishedEntry<JournalData, "journal"> & {
  readingTime: number;
  headings: Heading[];
};
export type ProfileEntry = Omit<ProfileData, "seo"> & {
  seo: NormalizedSeo;
  moduleKey: string;
};

export type SkillCatalog = SkillCatalogData;
export type { LocalizedText };

export interface ContentManifest {
  profiles: Partial<Record<Locale, ProfileEntry>>;
  pages: PageEntry[];
  projects: ProjectEntry[];
  journal: JournalEntry[];
  bookshelf: BookEntry[];
  experience: ExperienceEntry[];
  education: EducationEntry[];
  certifications: CertificationEntry[];
  skills: SkillCatalog;
}

export interface BrandAssetsState {
  portrait: { available: boolean; url: string | null };
  logo: { available: boolean; url: string | null };
  resumePdf: { available: boolean; url: string | null };
  ogImage: { available: boolean; url: string | null };
}

export interface BuildInfo {
  fixture: boolean;
  generatedAt: string;
  warnings: string[];
}

export interface ContentValidationIssue {
  file?: string;
  message: string;
}
