import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { extname, join, relative, resolve, sep } from "node:path";
import matter from "gray-matter";
import GithubSlugger from "github-slugger";
import type { z } from "zod";
import type { FeatureFlags } from "../../src/config/features";
import { PORTRAIT_PLACEHOLDER_SRC, type SiteConfig } from "../../src/config/site";
import {
  bookSchema,
  certificationSchema,
  educationSchema,
  experienceSchema,
  journalSchema,
  pageSchema,
  profileSchema,
  projectSchema,
  skillCatalogSchema,
  slugSchema,
  type BookData,
  type CertificationData,
  type EducationData,
  type ExperienceData,
  type JournalData,
  type PageData,
  type ProfileData,
  type ProjectData,
  type SkillCatalogData,
} from "../../src/content/schemas";
import type {
  BookEntry,
  BrandAssetsState,
  BuildInfo,
  CertificationEntry,
  ContentKind,
  ContentManifest,
  ContentSource,
  EducationEntry,
  ExperienceEntry,
  Heading,
  JournalEntry,
  Locale,
  NormalizedSeo,
  PageEntry,
  ProfileEntry,
  ProjectEntry,
} from "../../src/content/types";
import { LOCALES } from "../../src/lib/locales";
import { getAllRoutes, checkContentReferences } from "../../src/lib/routing/route-manifest";
import { normalizeRoutePath } from "../../src/lib/url";
import { applyGithubMetadata, parseGithubCache, type GithubCache } from "../../src/lib/github";

const COLLECTION_KINDS: ContentKind[] = [
  "pages",
  "projects",
  "journal",
  "bookshelf",
  "experience",
  "education",
  "certifications",
];
const BODY_KINDS = new Set<ContentKind>(["pages", "projects", "journal", "bookshelf"]);
const SLUG_MANAGED_KINDS = new Set<ContentKind>(["pages", "projects", "journal", "bookshelf"]);
const PUBLIC_FILE_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".avif",
  ".gif",
  ".svg",
  ".pdf",
  ".xml",
  ".txt",
  ".json",
]);

export class ContentValidationError extends Error {
  readonly issues: { file?: string; message: string }[];
  constructor(issues: { file?: string; message: string }[]) {
    super(
      `Content validation failed with ${issues.length} issue(s):\n${issues
        .map((issue) => `  - ${issue.file ? `${issue.file}: ` : ""}${issue.message}`)
        .join("\n")}`,
    );
    this.name = "ContentValidationError";
    this.issues = issues;
  }
}

interface RawFile {
  kind: ContentKind | "profile";
  locale: Locale;
  absoluteFilePath: string;
  relativeFilePath: string;
  body: string;
  rawData: Record<string, unknown>;
  dirAbs: string;
  dirName: string;
}

interface ProfileCandidate extends ContentSource {
  kind: "profile";
  data: ProfileData;
  slug: string;
  translationKey: string;
  moduleKey: string;
  dirAbs: string;
}

interface PageCandidate extends ContentSource {
  kind: "pages";
  data: PageData;
  dirAbs: string;
}

interface ProjectCandidate extends ContentSource {
  kind: "projects";
  data: ProjectData;
  dirAbs: string;
}

interface JournalCandidate extends ContentSource {
  kind: "journal";
  data: JournalData;
  dirAbs: string;
}

interface BookCandidate extends ContentSource {
  kind: "bookshelf";
  data: BookData;
  dirAbs: string;
}

interface ExperienceCandidate extends ContentSource {
  kind: "experience";
  data: ExperienceData;
  dirAbs: string;
}

interface EducationCandidate extends ContentSource {
  kind: "education";
  data: EducationData;
  dirAbs: string;
}

interface CertificationCandidate extends ContentSource {
  kind: "certifications";
  data: CertificationData;
  dirAbs: string;
}

type Candidate =
  | ProfileCandidate
  | PageCandidate
  | ProjectCandidate
  | JournalCandidate
  | BookCandidate
  | ExperienceCandidate
  | EducationCandidate
  | CertificationCandidate;

type BodyCandidate = PageCandidate | ProjectCandidate | JournalCandidate | BookCandidate;

export interface ContentBuildOptions {
  rootDir: string;
  contentDir: string;
  publicSourceDir: string;
  sitePublicDir: string;
  generatedDir: string;
  fixture: boolean;
  fixturePublicDir?: string;
  site: SiteConfig;
  features: FeatureFlags;
  now?: Date;
  write?: boolean;
  quiet?: boolean;
}

export interface ContentBuildResult {
  manifest: ContentManifest;
  brandAssets: BrandAssetsState;
  buildInfo: BuildInfo;
  counts: {
    profiles: number;
    pages: number;
    projects: number;
    journal: number;
    bookshelf: number;
    experience: number;
    education: number;
    certifications: number;
    skills: number;
    drafts: number;
    scheduled: number;
    modules: number;
    assetsCopied: number;
  };
  warnings: string[];
  usesMermaid: boolean;
}

const toPosix = (value: string): string => value.split(sep).join("/");

const relativeToRoot = (rootDir: string, filePath: string): string =>
  toPosix(relative(rootDir, filePath));

const sortedDirectoryEntries = (dir: string) =>
  readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));

const listFilesRecursive = (dir: string): string[] => {
  const files: string[] = [];
  for (const entry of sortedDirectoryEntries(dir)) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...listFilesRecursive(fullPath));
    else if (entry.isFile()) files.push(fullPath);
  }
  return files;
};

const copyDirectory = (source: string, destination: string): void => {
  mkdirSync(destination, { recursive: true });
  cpSync(source, destination, { recursive: true, force: true });
};

const findLocaleFile = (
  dirAbs: string,
  locale: Locale,
  rawFiles: RawFile[],
  context: Omit<RawFile, "body" | "rawData" | "absoluteFilePath" | "relativeFilePath">,
  issues: { file?: string; message: string }[],
  rootDir: string,
): void => {
  const candidates = [`${locale}.mdx`, `${locale}.md`]
    .map((fileName) => join(dirAbs, fileName))
    .filter((filePath) => existsSync(filePath) && statSync(filePath).isFile());

  if (candidates.length > 1) {
    issues.push({
      file: relativeToRoot(rootDir, dirAbs),
      message: `Found both ${locale}.mdx and ${locale}.md. Keep only one file per locale.`,
    });
    return;
  }
  const absoluteFilePath = candidates[0];
  if (!absoluteFilePath) return;

  try {
    const parsed = matter(readFileSync(absoluteFilePath, "utf8"));
    rawFiles.push({
      ...context,
      absoluteFilePath,
      relativeFilePath: relativeToRoot(rootDir, absoluteFilePath),
      body: parsed.content,
      rawData: parsed.data as Record<string, unknown>,
    });
  } catch (error) {
    issues.push({
      file: relativeToRoot(rootDir, absoluteFilePath),
      message: `Could not parse frontmatter: ${error instanceof Error ? error.message : String(error)}`,
    });
  }
};

const collectRawFiles = (
  contentDir: string,
  rootDir: string,
  issues: { file?: string; message: string }[],
): RawFile[] => {
  const rawFiles: RawFile[] = [];

  const profileDir = join(contentDir, "profile");
  if (existsSync(profileDir)) {
    for (const locale of LOCALES) {
      findLocaleFile(
        profileDir,
        locale,
        rawFiles,
        {
          kind: "profile",
          locale,
          dirAbs: profileDir,
          dirName: "profile",
        },
        issues,
        rootDir,
      );
    }
  }

  for (const kind of COLLECTION_KINDS) {
    const collectionDir = join(contentDir, kind);
    if (!existsSync(collectionDir)) continue;
    for (const entry of sortedDirectoryEntries(collectionDir)) {
      if (!entry.isDirectory() || entry.name.startsWith(".") || entry.name.startsWith("_"))
        continue;
      const entryDir = join(collectionDir, entry.name);
      for (const locale of LOCALES) {
        findLocaleFile(
          entryDir,
          locale,
          rawFiles,
          { kind, locale, dirAbs: entryDir, dirName: entry.name },
          issues,
          rootDir,
        );
      }
    }
  }

  return rawFiles;
};

const normalizeSeo = (
  seo: { title?: string | null; description?: string | null; noindex?: boolean } | undefined,
): NormalizedSeo => ({
  title: seo?.title ?? null,
  description: seo?.description ?? null,
  noindex: seo?.noindex ?? false,
});

const cleanInlineMarkdown = (value: string): string =>
  value
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[*_~]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const stripCodeFences = (body: string): string => {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const kept: string[] = [];
  let fence: string | null = null;
  for (const line of lines) {
    const trimmed = line.trimStart();
    const fenceMatch = /^(`{3,}|~{3,})/.exec(trimmed);
    if (fenceMatch) {
      const marker = fenceMatch[1]?.[0] ?? "`";
      if (!fence) {
        fence = marker;
        continue;
      }
      if (fence === marker) {
        fence = null;
        continue;
      }
    }
    if (!fence) kept.push(line);
  }
  return kept.join("\n");
};

export const markdownToPlainText = (body: string): string =>
  stripCodeFences(body)
    .replace(/^\s*(?:import|export)\s+.*$/gm, "")
    .replace(/^\s*#{1,6}\s+/gm, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/[*_~|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const countWords = (text: string): number =>
  text.split(/\s+/u).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

export const calculateReadingTime = (body: string, wordsPerMinute = 200): number => {
  const words = countWords(markdownToPlainText(body));
  return Math.max(1, Math.ceil(words / wordsPerMinute));
};

export const deriveExcerpt = (body: string, fallback: string, maxLength = 170): string => {
  const plain = markdownToPlainText(body);
  const source = plain.length >= 40 ? plain : fallback.trim();
  if (source.length <= maxLength) return source;
  const shortened = source.slice(0, maxLength - 1);
  const lastSpace = shortened.lastIndexOf(" ");
  return `${(lastSpace > maxLength * 0.6 ? shortened.slice(0, lastSpace) : shortened).trim()}…`;
};

export const extractHeadings = (body: string): Heading[] => {
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  for (const line of stripCodeFences(body).split("\n")) {
    const match = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(line.trim());
    if (!match) continue;
    const level = match[1]?.length === 2 ? 2 : 3;
    const text = cleanInlineMarkdown(match[2] ?? "");
    if (!text) continue;
    headings.push({ id: slugger.slug(text), text, level });
  }
  return headings;
};

const addIssuesFromZod = (
  issues: { file?: string; message: string }[],
  file: string,
  zodError: z.ZodError,
): void => {
  for (const issue of zodError.issues) {
    const path = issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
    issues.push({ file, message: `${path}${issue.message}` });
  }
};

const validateRawFile = (
  raw: RawFile,
  todayIso: string,
  issues: { file?: string; message: string }[],
): Candidate | null => {
  const base = {
    kind: raw.kind,
    locale: raw.locale,
    filePath: raw.relativeFilePath,
    absoluteFilePath: raw.absoluteFilePath,
    relativeFilePath: raw.relativeFilePath,
    body: raw.body,
    dirAbs: raw.dirAbs,
  };

  if (raw.kind === "profile") {
    const parsed = profileSchema.safeParse(raw.rawData);
    if (!parsed.success) {
      addIssuesFromZod(issues, raw.relativeFilePath, parsed.error);
      return null;
    }
    return {
      ...base,
      kind: "profile",
      data: parsed.data,
      draft: false,
      scheduled: false,
      published: true,
      slug: "profile",
      translationKey: "profile",
      moduleKey: `profile:${raw.locale}`,
    };
  }

  const schemaByKind: Record<ContentKind, z.ZodType> = {
    pages: pageSchema,
    projects: projectSchema,
    journal: journalSchema,
    bookshelf: bookSchema,
    experience: experienceSchema,
    education: educationSchema,
    certifications: certificationSchema,
  };

  const parsed = schemaByKind[raw.kind].safeParse(raw.rawData);
  if (!parsed.success) {
    addIssuesFromZod(issues, raw.relativeFilePath, parsed.error);
    return null;
  }

  const genericData = parsed.data as {
    draft: boolean;
    translationKey: string;
    slug?: string | null;
    publishedAt?: string;
  };
  const slug = SLUG_MANAGED_KINDS.has(raw.kind) ? (genericData.slug ?? raw.dirName) : raw.dirName;
  const slugResult = slugSchema.safeParse(slug);
  if (!slugResult.success) {
    issues.push({
      file: raw.relativeFilePath,
      message: `slug: "${slug}" must use lowercase letters, numbers, and single hyphens`,
    });
    return null;
  }

  const draft = genericData.draft;
  const scheduled = raw.kind === "journal" && !draft && (genericData.publishedAt ?? "") > todayIso;
  const published = !draft && !scheduled;
  const translationKey = genericData.translationKey;
  const moduleKey = `${raw.kind}:${raw.locale}:${slug}`;
  const common = {
    ...base,
    slug,
    translationKey,
    draft,
    scheduled,
    published,
    moduleKey,
  };

  switch (raw.kind) {
    case "pages":
      return { ...common, kind: "pages", data: parsed.data as PageData };
    case "projects":
      return { ...common, kind: "projects", data: parsed.data as ProjectData };
    case "journal":
      return { ...common, kind: "journal", data: parsed.data as JournalData };
    case "bookshelf":
      return { ...common, kind: "bookshelf", data: parsed.data as BookData };
    case "experience":
      return { ...common, kind: "experience", data: parsed.data as ExperienceData };
    case "education":
      return { ...common, kind: "education", data: parsed.data as EducationData };
    case "certifications":
      return { ...common, kind: "certifications", data: parsed.data as CertificationData };
  }
};

const parseSkillsCatalog = (
  contentDir: string,
  rootDir: string,
  issues: { file?: string; message: string }[],
): SkillCatalogData => {
  const skillsPath = join(contentDir, "skills", "skills.json");
  if (!existsSync(skillsPath)) {
    return { version: 1, coreSkills: [], categories: [] };
  }
  try {
    const parsed = JSON.parse(readFileSync(skillsPath, "utf8")) as unknown;
    const result = skillCatalogSchema.safeParse(parsed);
    if (!result.success) {
      addIssuesFromZod(issues, relativeToRoot(rootDir, skillsPath), result.error);
      return { version: 1, coreSkills: [], categories: [] };
    }
    const categoryIds = new Set<string>();
    for (const category of result.data.categories) {
      if (categoryIds.has(category.id)) {
        issues.push({
          file: relativeToRoot(rootDir, skillsPath),
          message: `Duplicate skill category id "${category.id}"`,
        });
      }
      categoryIds.add(category.id);
    }
    return result.data;
  } catch (error) {
    issues.push({
      file: relativeToRoot(rootDir, skillsPath),
      message: `Could not parse skills.json: ${error instanceof Error ? error.message : String(error)}`,
    });
    return { version: 1, coreSkills: [], categories: [] };
  }
};

const preparePublicDirectory = (
  options: ContentBuildOptions,
  candidates: readonly Candidate[],
): number => {
  rmSync(options.sitePublicDir, { recursive: true, force: true });
  mkdirSync(options.sitePublicDir, { recursive: true });
  if (existsSync(options.publicSourceDir)) {
    copyDirectory(options.publicSourceDir, options.sitePublicDir);
  }
  if (options.fixture && options.fixturePublicDir && existsSync(options.fixturePublicDir)) {
    copyDirectory(options.fixturePublicDir, options.sitePublicDir);
  }

  let assetsCopied = 0;
  for (const candidate of candidates) {
    if (candidate.kind === "profile" || !candidate.published) continue;
    const sourceAssets = join(candidate.dirAbs, "assets");
    if (!existsSync(sourceAssets) || !statSync(sourceAssets).isDirectory()) continue;
    const destination = join(
      options.sitePublicDir,
      "content-assets",
      candidate.kind,
      candidate.locale,
      candidate.slug,
      "assets",
    );
    copyDirectory(sourceAssets, destination);
    assetsCopied += listFilesRecursive(sourceAssets).length;
  }
  return assetsCopied;
};

const resolveContentAsset = (
  candidate: Candidate,
  value: string | null,
  fieldName: string,
  issues: { file?: string; message: string }[],
): string | null => {
  if (!value) return null;
  if (value.startsWith("/")) return value;
  if (/^[a-z][a-z\d+.-]*:/i.test(value)) {
    issues.push({
      file: candidate.relativeFilePath,
      message: `${fieldName}: use a local file inside assets/ or a public path beginning with "/"`,
    });
    return null;
  }
  const normalized = value.replace(/^\.\//, "");
  if (!normalized.startsWith("assets/") || normalized.split("/").includes("..")) {
    issues.push({
      file: candidate.relativeFilePath,
      message: `${fieldName}: relative assets must live under assets/ (for example ./assets/cover.webp)`,
    });
    return null;
  }
  const absoluteAsset = resolve(candidate.dirAbs, normalized);
  const assetsRoot = resolve(candidate.dirAbs, "assets");
  if (!absoluteAsset.startsWith(`${assetsRoot}${sep}`) && absoluteAsset !== assetsRoot) {
    issues.push({
      file: candidate.relativeFilePath,
      message: `${fieldName}: "${value}" escapes the entry's assets/ directory`,
    });
    return null;
  }
  if (!existsSync(absoluteAsset) || !statSync(absoluteAsset).isFile()) {
    issues.push({
      file: candidate.relativeFilePath,
      message: `${fieldName}: file "${value}" was not found (expected at ${toPosix(normalized)})`,
    });
    return null;
  }
  return `/content-assets/${candidate.kind}/${candidate.locale}/${candidate.slug}/${toPosix(normalized)}`;
};

const assetBaseFor = (kind: ContentKind, locale: Locale, slug: string): string =>
  `/content-assets/${kind}/${locale}/${slug}/`;

const buildManifest = (
  candidates: readonly Candidate[],
  skills: SkillCatalogData,
  issues: { file?: string; message: string }[],
): ContentManifest => {
  const published = candidates.filter((candidate) => candidate.published);
  const manifest: ContentManifest = {
    profiles: {},
    pages: [],
    projects: [],
    journal: [],
    bookshelf: [],
    experience: [],
    education: [],
    certifications: [],
    skills,
  };

  for (const candidate of published) {
    const assetBase =
      candidate.kind === "profile"
        ? ""
        : assetBaseFor(candidate.kind, candidate.locale, candidate.slug);

    switch (candidate.kind) {
      case "profile": {
        const { seo, ...profileRest } = candidate.data;
        const profile: ProfileEntry = {
          ...profileRest,
          seo: normalizeSeo(seo),
          moduleKey: candidate.moduleKey,
        };
        manifest.profiles[candidate.locale] = profile;
        break;
      }
      case "pages": {
        const { draft: _draft, slug: _slug, seo, ...pageRest } = candidate.data;
        const page: PageEntry = {
          ...pageRest,
          kind: "pages",
          id: candidate.moduleKey,
          slug: candidate.slug,
          moduleKey: candidate.moduleKey,
          seo: normalizeSeo(seo),
          assetBase,
        };
        manifest.pages.push(page);
        break;
      }
      case "projects": {
        const { draft: _draft, slug: _slug, seo, cover: rawCover, ...projectRest } = candidate.data;
        const cover = resolveContentAsset(candidate, rawCover, "cover", issues);
        const project: ProjectEntry = {
          ...projectRest,
          kind: "projects",
          id: candidate.moduleKey,
          slug: candidate.slug,
          moduleKey: candidate.moduleKey,
          seo: normalizeSeo(seo),
          assetBase,
          cover,
        };
        manifest.projects.push(project);
        break;
      }
      case "journal": {
        const {
          draft: _draft,
          slug: _slug,
          seo,
          cover: rawCover,
          excerpt: rawExcerpt,
          ...journalRest
        } = candidate.data;
        const cover = resolveContentAsset(candidate, rawCover, "cover", issues);
        const entry: JournalEntry = {
          ...journalRest,
          kind: "journal",
          id: candidate.moduleKey,
          slug: candidate.slug,
          moduleKey: candidate.moduleKey,
          seo: normalizeSeo(seo),
          assetBase,
          cover,
          excerpt: rawExcerpt ?? deriveExcerpt(candidate.body, candidate.data.description),
          readingTime: calculateReadingTime(candidate.body),
          headings: extractHeadings(candidate.body),
        };
        manifest.journal.push(entry);
        break;
      }
      case "bookshelf": {
        const { draft: _draft, slug: _slug, seo, cover: rawCover, ...bookRest } = candidate.data;
        const cover = resolveContentAsset(candidate, rawCover, "cover", issues);
        const book: BookEntry = {
          ...bookRest,
          kind: "bookshelf",
          id: candidate.moduleKey,
          slug: candidate.slug,
          moduleKey: candidate.moduleKey,
          seo: normalizeSeo(seo),
          assetBase,
          cover,
        };
        manifest.bookshelf.push(book);
        break;
      }
      case "experience": {
        const { draft: _draft, seo, ...experienceRest } = candidate.data;
        const entry: ExperienceEntry = {
          ...experienceRest,
          kind: "experience",
          id: candidate.moduleKey,
          slug: candidate.slug,
          moduleKey: candidate.moduleKey,
          seo: normalizeSeo(seo),
          assetBase,
        };
        manifest.experience.push(entry);
        break;
      }
      case "education": {
        const {
          draft: _draft,
          seo,
          certificateImage: rawCertificate,
          ...educationRest
        } = candidate.data;
        const certificateImage = resolveContentAsset(
          candidate,
          rawCertificate,
          "certificateImage",
          issues,
        );
        const entry: EducationEntry = {
          ...educationRest,
          kind: "education",
          id: candidate.moduleKey,
          slug: candidate.slug,
          moduleKey: candidate.moduleKey,
          seo: normalizeSeo(seo),
          assetBase,
          certificateImage,
        };
        manifest.education.push(entry);
        break;
      }
      case "certifications": {
        const { draft: _draft, seo, ...certificationRest } = candidate.data;
        const entry: CertificationEntry = {
          ...certificationRest,
          kind: "certifications",
          id: candidate.moduleKey,
          slug: candidate.slug,
          moduleKey: candidate.moduleKey,
          seo: normalizeSeo(seo),
          assetBase,
        };
        manifest.certifications.push(entry);
        break;
      }
    }
  }

  const sortByLocaleAndSlug = <T extends { locale: Locale; slug: string }>(items: T[]): T[] =>
    items.sort((a, b) => a.locale.localeCompare(b.locale) || a.slug.localeCompare(b.slug));

  sortByLocaleAndSlug(manifest.pages);
  sortByLocaleAndSlug(manifest.projects);
  sortByLocaleAndSlug(manifest.journal);
  sortByLocaleAndSlug(manifest.bookshelf);
  sortByLocaleAndSlug(manifest.experience);
  sortByLocaleAndSlug(manifest.education);
  sortByLocaleAndSlug(manifest.certifications);

  return manifest;
};

const resolvePublicFile = (
  publicDir: string,
  publicPath: string | null | undefined,
): { available: boolean; url: string | null } => {
  const value = publicPath?.trim();
  if (!value || !value.startsWith("/") || /^https?:/i.test(value)) {
    return { available: false, url: null };
  }
  const candidate = resolve(publicDir, `.${value.split(/[?#]/, 1)[0] ?? value}`);
  const rootWithSep = `${resolve(publicDir)}${sep}`;
  if (!candidate.startsWith(rootWithSep)) return { available: false, url: null };
  if (!existsSync(candidate) || !statSync(candidate).isFile()) {
    return { available: false, url: null };
  }
  return { available: true, url: value };
};

const hasLocalizedAlt = (alt: { en: string; fa: string } | null): boolean =>
  Boolean(alt && alt.en.trim().length > 0 && alt.fa.trim().length > 0);

const computeBrandAssets = (
  site: SiteConfig,
  sitePublicDir: string,
  warnings: string[],
): BrandAssetsState => {
  let portraitAvailable = false;
  let portraitUrl: string | null = null;
  if (site.portrait.mode === "placeholder") {
    const placeholderFile = resolvePublicFile(sitePublicDir, PORTRAIT_PLACEHOLDER_SRC);
    if (placeholderFile.available) {
      portraitAvailable = true;
      portraitUrl = PORTRAIT_PLACEHOLDER_SRC;
    } else {
      warnings.push(
        `Portrait placeholder asset not found: ${PORTRAIT_PLACEHOLDER_SRC}; rendering the photo-free hero.`,
      );
    }
  } else if (site.portrait.mode === "photo") {
    const portraitFile = resolvePublicFile(sitePublicDir, site.portrait.src);
    const hasAlt = hasLocalizedAlt(site.portrait.alt);
    portraitAvailable = portraitFile.available && hasAlt;
    if (!site.portrait.src)
      warnings.push(
        "Portrait is enabled but portrait.src is empty; rendering the photo-free hero.",
      );
    else if (!portraitFile.available)
      warnings.push(
        `Portrait asset not found in the active public directory: ${site.portrait.src}; rendering the photo-free hero.`,
      );
    if (!hasAlt)
      warnings.push(
        "Portrait photo mode requires alt text for both locales; rendering the photo-free hero.",
      );
    if (portraitAvailable) portraitUrl = site.portrait.src;
  }

  const logoFile = resolvePublicFile(sitePublicDir, site.logo.src);
  const logoAvailable = site.logo.enabled && logoFile.available && hasLocalizedAlt(site.logo.alt);
  if (site.logo.enabled) {
    if (!site.logo.src)
      warnings.push("Logo is enabled but logo.src is empty; continuing with the plain text name.");
    else if (!logoFile.available)
      warnings.push(`Logo asset not found: ${site.logo.src}; continuing with the plain text name.`);
    if (!hasLocalizedAlt(site.logo.alt))
      warnings.push(
        "Logo is enabled but alt text for both locales is missing; continuing with the plain text name.",
      );
  }

  const resumeFile = resolvePublicFile(sitePublicDir, site.resumePdf.src);
  const resumeAvailable = site.resumePdf.enabled && resumeFile.available;
  if (site.resumePdf.enabled && !resumeFile.available) {
    warnings.push(
      `Resume PDF is enabled but the file was not found: ${site.resumePdf.src ?? "(empty)"}; hiding the PDF download button.`,
    );
  }

  const ogFile = resolvePublicFile(sitePublicDir, site.ogImage);
  if (!ogFile.available && site.ogImage) {
    warnings.push(`Open Graph image not found: ${site.ogImage}; og:image tags will be omitted.`);
  }

  return {
    portrait: { available: portraitAvailable, url: portraitUrl },
    logo: { available: logoAvailable, url: logoAvailable ? site.logo.src : null },
    resumePdf: { available: resumeAvailable, url: resumeAvailable ? site.resumePdf.src : null },
    ogImage: { available: ogFile.available, url: ogFile.available ? site.ogImage : null },
  };
};

const validateSiteConfig = (
  site: SiteConfig,
  features: FeatureFlags,
  issues: { file?: string; message: string }[],
  warnings: string[],
): void => {
  for (const [field, value] of [
    ["contact.github", site.contact.github],
    ["contact.linkedin", site.contact.linkedin],
  ] as const) {
    if (value && !/^https?:\/\//i.test(value)) {
      issues.push({
        file: "src/config/site.ts",
        message: `${field} must be an absolute http(s) URL`,
      });
    }
  }
  if (site.contact.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(site.contact.email)) {
    issues.push({
      file: "src/config/site.ts",
      message: "contact.email must be a valid email address",
    });
  }
  if (features.contactForm) {
    if (!site.contactForm.endpoint || !site.contactForm.providerName) {
      issues.push({
        file: "src/config/site.ts",
        message:
          "features.contactForm is enabled, but contactForm.endpoint and contactForm.providerName must be configured",
      });
    } else if (!/^https:\/\//i.test(site.contactForm.endpoint)) {
      issues.push({
        file: "src/config/site.ts",
        message: "contactForm.endpoint must be an https URL provided by your form service",
      });
    }
  } else if (site.contactForm.endpoint || site.contactForm.providerName) {
    warnings.push(
      "Contact form provider settings are present but features.contactForm is false; the form will not render.",
    );
  }
  if (features.analytics || site.analytics.enabled) {
    issues.push({
      file: "src/config/features.ts",
      message:
        "Analytics is intentionally not implemented and must remain disabled so the site stays tracking-free by default.",
    });
  }
  if (features.githubIntegration) {
    if (!site.github.username || site.github.selectedRepositories.length === 0) {
      warnings.push(
        "features.githubIntegration is enabled but github.username or github.selectedRepositories is empty; GitHub metadata will be skipped.",
      );
    }
  }
};

const validateInternalLinks = (
  candidates: readonly Candidate[],
  manifest: ContentManifest,
  features: FeatureFlags,
  sitePublicDir: string,
  issues: { file?: string; message: string }[],
): void => {
  const routes = getAllRoutes(manifest, features);
  const routePaths = new Set(routes.map((route) => normalizeRoutePath(route.path)));
  const buildOutputPaths = new Set([
    "/sitemap.xml",
    "/robots.txt",
    "/rss.xml",
    "/fa/rss.xml",
    "/404.html",
    "/search-index.en.json",
    "/search-index.fa.json",
  ]);

  const checkTarget = (target: string, candidate: BodyCandidate) => {
    const raw = target.trim();
    if (!raw || raw.startsWith("#") || raw.startsWith("./") || raw.startsWith("../")) return;
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(raw)) return;
    if (!raw.startsWith("/")) return;

    const withoutHash = raw.split(/[?#]/, 1)[0] ?? raw;
    const normalized = normalizeRoutePath(withoutHash);
    const asPublicPath = withoutHash.split(/[?#]/, 1)[0] ?? withoutHash;
    const isAsset = PUBLIC_FILE_EXTENSIONS.has(extname(asPublicPath).toLowerCase());

    if (!isAsset && routePaths.has(normalized)) return;
    if (buildOutputPaths.has(normalized)) return;

    const publicCandidate = resolve(sitePublicDir, `.${asPublicPath}`);
    if (
      publicCandidate.startsWith(`${resolve(sitePublicDir)}${sep}`) &&
      existsSync(publicCandidate) &&
      statSync(publicCandidate).isFile()
    ) {
      return;
    }
    issues.push({
      file: candidate.relativeFilePath,
      message: `Internal link "${raw}" does not match a published route or public asset`,
    });
  };

  for (const candidate of candidates) {
    if (candidate.kind === "profile" || !candidate.published || !BODY_KINDS.has(candidate.kind))
      continue;
    const body = stripCodeFences(candidate.body).replace(/`[^`]*`/g, "");
    const bodyCandidate = candidate as BodyCandidate;
    const linkPattern = /(?<!!)\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
    for (const match of body.matchAll(linkPattern)) {
      if (match[1]) checkTarget(match[1], bodyCandidate);
    }
    const hrefPattern = /\bhref\s*=\s*["']([^"']+)["']/g;
    for (const match of body.matchAll(hrefPattern)) {
      if (match[1]) checkTarget(match[1], bodyCandidate);
    }
  }
};

const writeGeneratedFiles = (
  options: ContentBuildOptions,
  manifest: ContentManifest,
  brandAssets: BrandAssetsState,
  buildInfo: BuildInfo,
  modules: { moduleKey: string; relativeImport: string }[],
): void => {
  mkdirSync(options.generatedDir, { recursive: true });
  const manifestPath = join(options.generatedDir, "content-manifest.json");
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

  const moduleLines = modules.map(
    (moduleEntry, index) => `import M${index} from ${JSON.stringify(moduleEntry.relativeImport)};`,
  );
  const mapLines = modules.map(
    (moduleEntry, index) => `  ${JSON.stringify(moduleEntry.moduleKey)}: M${index},`,
  );
  const modulesSource = `/* AUTO-GENERATED by scripts/generate-content.ts. Do not edit by hand. */
import type { ComponentType } from "react";

export type ContentComponent = ComponentType<Record<string, unknown>>;

${moduleLines.join("\n")}

export const contentModules: Record<string, ContentComponent> = {
${mapLines.join("\n")}
};
`;
  writeFileSync(join(options.generatedDir, "content-modules.ts"), modulesSource);
  writeFileSync(
    join(options.generatedDir, "brand-assets.json"),
    `${JSON.stringify(brandAssets, null, 2)}\n`,
  );
  writeFileSync(
    join(options.generatedDir, "build-info.json"),
    `${JSON.stringify(buildInfo, null, 2)}\n`,
  );
};

export const runContentBuild = (options: ContentBuildOptions): ContentBuildResult => {
  const now = options.now ?? new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const issues: { file?: string; message: string }[] = [];
  const warnings: string[] = [];

  validateSiteConfig(options.site, options.features, issues, warnings);

  const rawFiles = collectRawFiles(options.contentDir, options.rootDir, issues);
  const candidates: Candidate[] = [];
  for (const raw of rawFiles) {
    const candidate = validateRawFile(raw, todayIso, issues);
    if (candidate) candidates.push(candidate);
  }

  // Duplicate slugs and translation keys (drafts are included so publishing later cannot collide).
  const bySlug = new Map<string, Candidate[]>();
  const byTranslation = new Map<string, Candidate[]>();
  for (const candidate of candidates) {
    if (candidate.kind === "profile") continue;
    const slugId = `${candidate.kind}:${candidate.locale}:${candidate.slug}`;
    bySlug.set(slugId, [...(bySlug.get(slugId) ?? []), candidate]);
    const translationId = `${candidate.kind}:${candidate.locale}:${candidate.translationKey}`;
    byTranslation.set(translationId, [...(byTranslation.get(translationId) ?? []), candidate]);
  }
  for (const group of bySlug.values()) {
    if (group.length > 1) {
      issues.push({
        file: group.map((item) => item.relativeFilePath).join(", "),
        message: `Duplicate slug "${group[0]?.slug}" in ${group[0]?.kind} for locale ${group[0]?.locale}`,
      });
    }
  }
  for (const group of byTranslation.values()) {
    if (group.length > 1) {
      issues.push({
        file: group.map((item) => item.relativeFilePath).join(", "),
        message: `Duplicate translationKey "${group[0]?.translationKey}" in ${group[0]?.kind} for locale ${group[0]?.locale}`,
      });
    }
  }

  // Required published pages and profiles keep navigation and core routes from becoming empty.
  for (const locale of LOCALES) {
    if (!candidates.some((c) => c.kind === "profile" && c.locale === locale && c.published)) {
      issues.push({
        file: `content/profile/${locale}.md`,
        message: `Missing required published profile for locale "${locale}"`,
      });
    }
    for (const requiredPage of ["about", "privacy"] as const) {
      if (
        !candidates.some(
          (c) =>
            c.kind === "pages" && c.locale === locale && c.slug === requiredPage && c.published,
        )
      ) {
        issues.push({
          file: `content/pages/${requiredPage}/${locale}.mdx`,
          message: `Missing required published page "${requiredPage}" for locale "${locale}" (draft files are not published)`,
        });
      }
    }
  }

  const skills = parseSkillsCatalog(options.contentDir, options.rootDir, issues);

  if (issues.length > 0) {
    throw new ContentValidationError(issues);
  }

  const assetsCopied = preparePublicDirectory(options, candidates);
  let manifest = buildManifest(candidates, skills, issues);
  if (options.features.githubIntegration) {
    const cachePath = resolve(options.rootDir, options.site.github.cacheFile);
    if (existsSync(cachePath)) {
      try {
        const cache: GithubCache | null = parseGithubCache(
          JSON.parse(readFileSync(cachePath, "utf8")),
        );
        if (cache) manifest = applyGithubMetadata(manifest, cache, options.site, options.features);
        else warnings.push(`GitHub cache file is malformed: ${options.site.github.cacheFile}`);
      } catch {
        warnings.push(`Could not read GitHub cache file: ${options.site.github.cacheFile}`);
      }
    } else {
      warnings.push(
        "features.githubIntegration is enabled but no GitHub cache is available; project pages will use authored content only.",
      );
    }
  }
  const brandAssets = computeBrandAssets(options.site, options.sitePublicDir, warnings);

  if (issues.length > 0) {
    throw new ContentValidationError(issues);
  }

  const referenceIssues = checkContentReferences(manifest);
  for (const issue of referenceIssues) issues.push(issue);
  validateInternalLinks(candidates, manifest, options.features, options.sitePublicDir, issues);

  if (issues.length > 0) {
    throw new ContentValidationError(issues);
  }

  const bodyCandidates = candidates.filter(
    (candidate): candidate is BodyCandidate =>
      candidate.kind !== "profile" && BODY_KINDS.has(candidate.kind),
  );
  const usesMermaid = bodyCandidates.some(
    (candidate) => candidate.published && /<MermaidDiagram\b/.test(candidate.body),
  );

  const modules = bodyCandidates
    .filter((candidate) => candidate.published)
    .sort((a, b) => a.moduleKey.localeCompare(b.moduleKey))
    .map((candidate) => {
      const rel = toPosix(relative(options.generatedDir, candidate.absoluteFilePath));
      return {
        moduleKey: candidate.moduleKey,
        relativeImport: rel.startsWith(".") ? rel : `./${rel}`,
      };
    });

  const buildInfo: BuildInfo = {
    fixture: options.fixture,
    generatedAt: now.toISOString(),
    warnings,
  };

  const counts = {
    profiles: Object.keys(manifest.profiles).length,
    pages: manifest.pages.length,
    projects: manifest.projects.length,
    journal: manifest.journal.length,
    bookshelf: manifest.bookshelf.length,
    experience: manifest.experience.length,
    education: manifest.education.length,
    certifications: manifest.certifications.length,
    skills: manifest.skills.categories.reduce(
      (total, category) => total + category.skills.length,
      0,
    ),
    drafts: candidates.filter((candidate) => candidate.kind !== "profile" && candidate.draft)
      .length,
    scheduled: candidates.filter((candidate) => candidate.scheduled).length,
    modules: modules.length,
    assetsCopied,
  };

  if (options.write !== false) {
    writeGeneratedFiles(options, manifest, brandAssets, buildInfo, modules);
  }

  if (!options.quiet) {
    const draftFiles = rawFiles.length - candidates.length;
    console.log(
      `[content] Published: ${counts.pages} pages, ${counts.projects} projects, ${counts.journal} articles, ${counts.bookshelf} books, ${counts.experience} experience, ${counts.education} education, ${counts.certifications} certifications, ${counts.skills} skills.`,
    );
    console.log(
      `[content] Skipped: ${counts.drafts} draft, ${counts.scheduled} scheduled, ${draftFiles} invalid files excluded; copied ${assetsCopied} asset file(s).`,
    );
    for (const warning of warnings) console.warn(`[content] Warning: ${warning}`);
  }

  return { manifest, brandAssets, buildInfo, counts, warnings, usesMermaid };
};

/** Validate a temp/fixture content tree without writing generated app files. */
export const validateContentTree = (
  options: Omit<ContentBuildOptions, "generatedDir" | "write" | "quiet">,
): ContentBuildResult =>
  runContentBuild({
    ...options,
    generatedDir: join(options.rootDir, ".cache", "content-validation"),
    write: false,
    quiet: true,
  });

export const copyTextForTests = (rootDir: string, filePath: string): string =>
  readFileSync(join(rootDir, filePath), "utf8");
