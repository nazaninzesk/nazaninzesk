import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import type { SiteConfig } from "../src/config/site";
import { parseGithubCache, type GithubCache, type GithubRepoSummary } from "../src/lib/github";

const API_ROOT = "https://api.github.com";

interface GithubApiRepo {
  full_name?: string;
  html_url?: string;
  description?: string | null;
  homepage?: string | null;
  topics?: string[];
  language?: string | null;
  languages_url?: string;
  updated_at?: string | null;
  archived?: boolean;
  fork?: boolean;
}

const githubHeaders = (token: string | undefined): Record<string, string> => ({
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "zahra-eskandari-portfolio-build",
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

/** Fetch metadata for explicitly selected public repositories only. Never stores tokens or avatar URLs. */
export const fetchGithubCache = async (
  site: SiteConfig,
  rootDir: string,
  token = process.env.GITHUB_TOKEN,
): Promise<GithubCache | null> => {
  const username = site.github.username?.trim();
  const selected = site.github.selectedRepositories;
  if (!username || selected.length === 0) return null;

  const cachePath = resolve(rootDir, site.github.cacheFile);
  let previous: GithubCache | null = null;
  if (existsSync(cachePath)) {
    try {
      previous = parseGithubCache(JSON.parse(readFileSync(cachePath, "utf8")));
    } catch {
      previous = null;
    }
  }

  const headers = githubHeaders(token);
  const repositories: Record<string, GithubRepoSummary> = {};
  for (const repo of selected.slice(0, 20)) {
    const response = await fetch(
      `${API_ROOT}/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo)}`,
      {
        headers,
      },
    );
    if (!response.ok) {
      throw new Error(`GitHub API request failed for ${username}/${repo}: HTTP ${response.status}`);
    }
    const data = (await response.json()) as GithubApiRepo;
    const languages: string[] = [];
    if (data.languages_url) {
      const languageResponse = await fetch(data.languages_url, { headers });
      if (languageResponse.ok) {
        const languageData = (await languageResponse.json()) as Record<string, number>;
        languages.push(
          ...Object.entries(languageData)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([language]) => language),
        );
      }
    }
    if (languages.length === 0 && typeof data.language === "string") {
      languages.push(data.language);
    }
    repositories[repo] = {
      fullName: data.full_name ?? `${username}/${repo}`,
      htmlUrl: data.html_url ?? `https://github.com/${username}/${repo}`,
      description: typeof data.description === "string" ? data.description : null,
      homepage:
        typeof data.homepage === "string" && data.homepage.trim() ? data.homepage.trim() : null,
      topics: Array.isArray(data.topics)
        ? data.topics.filter((topic): topic is string => typeof topic === "string")
        : [],
      languages,
      updatedAt: typeof data.updated_at === "string" ? data.updated_at : null,
      archived: data.archived === true,
      fork: data.fork === true,
    };
  }

  const cache: GithubCache = {
    fetchedAt: new Date().toISOString(),
    username,
    repositories,
  };
  const merged: GithubCache = previous
    ? {
        ...cache,
        repositories: {
          ...Object.fromEntries(
            Object.entries(previous.repositories).filter(([name]) => !selected.includes(name)),
          ),
          ...cache.repositories,
        },
      }
    : cache;
  mkdirSync(dirname(cachePath), { recursive: true });
  const temporaryPath = `${cachePath}.tmp`;
  writeFileSync(temporaryPath, `${JSON.stringify(merged, null, 2)}\n`);
  renameSync(temporaryPath, cachePath);
  return merged;
};
