import type { FeatureFlags } from "@/config/features";
import type { SiteConfig } from "@/config/site";
import type { ContentManifest, ProjectEntry } from "@/content/types";

export interface GithubRepoSummary {
  fullName: string;
  htmlUrl: string;
  description: string | null;
  homepage: string | null;
  topics: string[];
  languages: string[];
  updatedAt: string | null;
  archived: boolean;
  fork: boolean;
}

export interface GithubCache {
  fetchedAt: string;
  username: string;
  repositories: Record<string, GithubRepoSummary>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const parseGithubCache = (value: unknown): GithubCache | null => {
  if (
    !isRecord(value) ||
    typeof value.fetchedAt !== "string" ||
    typeof value.username !== "string"
  ) {
    return null;
  }
  if (!isRecord(value.repositories)) return null;
  const repositories: Record<string, GithubRepoSummary> = {};
  for (const [name, entry] of Object.entries(value.repositories)) {
    if (!isRecord(entry)) return null;
    if (typeof entry.fullName !== "string" || typeof entry.htmlUrl !== "string") return null;
    repositories[name] = {
      fullName: entry.fullName,
      htmlUrl: entry.htmlUrl,
      description: typeof entry.description === "string" ? entry.description : null,
      homepage: typeof entry.homepage === "string" ? entry.homepage : null,
      topics: Array.isArray(entry.topics)
        ? entry.topics.filter((topic): topic is string => typeof topic === "string")
        : [],
      languages: Array.isArray(entry.languages)
        ? entry.languages.filter((language): language is string => typeof language === "string")
        : [],
      updatedAt: typeof entry.updatedAt === "string" ? entry.updatedAt : null,
      archived: entry.archived === true,
      fork: entry.fork === true,
    };
  }
  return { fetchedAt: value.fetchedAt, username: value.username, repositories };
};

/**
 * Attach selected, opt-in GitHub metadata to manually authored project entries.
 * Only projects that already exist in Markdown/MDX and explicitly name a selected
 * repository receive supplemental data; authored wording, links and technologies
 * are never overwritten. No avatars or profile images are ever imported.
 */
export const applyGithubMetadata = (
  manifest: ContentManifest,
  cache: GithubCache | null,
  site: SiteConfig,
  features: FeatureFlags,
): ContentManifest => {
  if (!features.githubIntegration || !cache) return manifest;
  const selected = new Set(site.github.selectedRepositories);
  const projects = manifest.projects.map((project) => {
    const repoName = project.githubRepo;
    if (!repoName || !selected.has(repoName)) return project;
    const summary = cache.repositories[repoName];
    if (!summary) return project;
    const enriched: ProjectEntry = {
      ...project,
      github: {
        ...summary,
        description: project.description,
        homepage: project.demo ?? summary.homepage,
      },
    };
    return enriched;
  });
  return { ...manifest, projects };
};
