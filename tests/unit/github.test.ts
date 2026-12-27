// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveFeatures } from "@/config/features";
import { baseSiteConfig, type SiteConfig } from "@/config/site";
import { applyGithubMetadata, parseGithubCache, type GithubCache } from "@/lib/github";
import { fetchGithubCache } from "../../scripts/fetch-github";
import { getTestContent } from "../helpers/content";

const originalFetch = globalThis.fetch;
const tempDirs: string[] = [];

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const cache: GithubCache = {
  fetchedAt: "2026-12-16T00:00:00.000Z",
  username: "octo",
  repositories: {
    "repo-a": {
      fullName: "octo/repo-a",
      htmlUrl: "https://github.com/octo/repo-a",
      description: "Automated description that must not replace authored copy",
      homepage: "https://auto.example.com",
      topics: ["testing", "typescript"],
      languages: ["TypeScript", "CSS"],
      updatedAt: "2026-12-01T00:00:00Z",
      archived: false,
      fork: false,
    },
    "repo-b": {
      fullName: "octo/repo-b",
      htmlUrl: "https://github.com/octo/repo-b",
      description: "B",
      homepage: null,
      topics: [],
      languages: ["JavaScript"],
      updatedAt: null,
      archived: false,
      fork: true,
    },
    "repo-c": {
      fullName: "octo/repo-c",
      htmlUrl: "https://github.com/octo/repo-c",
      description: "C",
      homepage: null,
      topics: [],
      languages: ["Python"],
      updatedAt: null,
      archived: false,
      fork: false,
    },
  },
};

const site: SiteConfig = {
  ...baseSiteConfig,
  github: {
    username: "octo",
    profileUrl: "https://github.com/octo",
    selectedRepositories: ["repo-a", "repo-b"],
    cacheFile: "content/github-cache.json",
  },
};

describe("GitHub cache validation", () => {
  it("parses valid normalized caches and rejects malformed data", () => {
    expect(parseGithubCache(cache)).toEqual(cache);
    expect(parseGithubCache(null)).toBeNull();
    expect(parseGithubCache({ fetchedAt: "x" })).toBeNull();
    expect(parseGithubCache({ ...cache, repositories: [] })).toBeNull();
    expect(
      parseGithubCache({ ...cache, repositories: { bad: { fullName: "octo/bad" } } }),
    ).toBeNull();
  });
});

describe("manual-first project metadata merge", () => {
  const source = getTestContent("fixture");
  const manifest = {
    ...source.manifest,
    projects: source.manifest.projects.map((project) => ({
      ...project,
      githubRepo:
        project.locale === "en" && project.slug === "focus-board"
          ? "repo-a"
          : project.locale === "en" && project.slug === "quality-checklist"
            ? "repo-b"
            : project.locale === "en" && project.slug === "campus-notes"
              ? "repo-c"
              : null,
    })),
  };

  it("returns the manifest unchanged when integration is disabled or no cache exists", () => {
    expect(
      applyGithubMetadata(manifest, cache, site, {
        ...resolveFeatures(false),
        githubIntegration: false,
      }),
    ).toBe(manifest);
    expect(
      applyGithubMetadata(manifest, null, site, {
        ...resolveFeatures(false),
        githubIntegration: true,
      }),
    ).toBe(manifest);
  });

  it("attaches metadata only to authored projects referencing selected repositories", () => {
    const enriched = applyGithubMetadata(manifest, cache, site, {
      ...resolveFeatures(false),
      githubIntegration: true,
    });
    const authored = manifest.projects.find(
      (project) => project.locale === "en" && project.slug === "focus-board",
    );
    const first = enriched.projects.find(
      (project) => project.locale === "en" && project.slug === "focus-board",
    );
    const second = enriched.projects.find(
      (project) => project.locale === "en" && project.slug === "quality-checklist",
    );
    const third = enriched.projects.find(
      (project) => project.locale === "en" && project.slug === "campus-notes",
    );
    const untranslatedFa = enriched.projects.find(
      (project) => project.locale === "fa" && project.slug === "focus-board",
    );
    expect(first?.github).toBeDefined();
    expect(first?.github?.fullName).toBe("octo/repo-a");
    expect(first?.github?.languages).toEqual(["TypeScript", "CSS"]);
    expect(first?.github?.topics).toEqual(["testing", "typescript"]);
    // Manually authored wording and demo link always win.
    expect(first?.github?.description).toBe(authored?.description);
    expect(first?.github?.homepage).toBe(authored?.demo);
    expect(second?.github?.fullName).toBe("octo/repo-b");
    expect(second?.github?.description).toBe(
      manifest.projects.find(
        (project) => project.locale === "en" && project.slug === "quality-checklist",
      )?.description,
    );
    // repo-c is explicitly not selected; projects without a repo stay untouched.
    expect(third?.github).toBeUndefined();
    expect(untranslatedFa?.github).toBeUndefined();
    // Original authored fields are not mutated.
    expect(first?.title).toBe(authored?.title);
    expect(first?.technologies).toEqual(authored?.technologies);
    expect(first?.githubRepo).toBe("repo-a");
  });
});

describe("optional GitHub fetch script", () => {
  it("fetches only selected repositories, normalizes public metadata, and leaves tokens out of cache", async () => {
    const root = mkdtempSync(join(tmpdir(), "zahra-github-test-"));
    tempDirs.push(root);
    const calls: { url: string; headers: Record<string, string> }[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, headers: (init?.headers ?? {}) as Record<string, string> });
      if (url.endsWith("/repos/octo/repo-a")) {
        return new Response(
          JSON.stringify({
            full_name: "octo/repo-a",
            html_url: "https://github.com/octo/repo-a",
            description: "Public description",
            homepage: "https://repo-a.example.com",
            topics: ["testing", "portfolio"],
            language: "TypeScript",
            languages_url: "https://api.github.com/repos/octo/repo-a/languages",
            updated_at: "2026-12-10T10:00:00Z",
            archived: false,
            fork: false,
            avatar_url: "https://avatars.githubusercontent.com/u/1",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url === "https://api.github.com/repos/octo/repo-a/languages") {
        return new Response(JSON.stringify({ TypeScript: 900, CSS: 200, HTML: 50 }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      throw new Error("Unexpected URL " + url);
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const fetchSite: SiteConfig = {
      ...site,
      github: { ...site.github, selectedRepositories: ["repo-a"] },
    };
    const result = await fetchGithubCache(fetchSite, root, "secret-token");
    expect(result?.repositories["repo-a"]).toMatchObject({
      fullName: "octo/repo-a",
      htmlUrl: "https://github.com/octo/repo-a",
      description: "Public description",
      homepage: "https://repo-a.example.com",
      topics: ["testing", "portfolio"],
      languages: ["TypeScript", "CSS", "HTML"],
      updatedAt: "2026-12-10T10:00:00Z",
    });
    expect(result?.repositories["repo-b"]).toBeUndefined();
    expect(calls).toHaveLength(2);
    expect(calls.every((call) => !call.url.includes("repo-b"))).toBe(true);
    expect(calls[0]?.headers.Authorization).toBe("Bearer secret-token");
    expect(calls[0]?.headers["User-Agent"]).toContain("portfolio-build");

    const cacheFile = readFileSync(join(root, "content/github-cache.json"), "utf8");
    expect(cacheFile).not.toContain("secret-token");
    expect(cacheFile).not.toContain("avatar");
    expect(cacheFile).toContain("repo-a");
    expect(JSON.parse(cacheFile)).toMatchObject({ username: "octo" });
  });

  it("fails cleanly and preserves the previous cache when the GitHub API is unavailable", async () => {
    const root = mkdtempSync(join(tmpdir(), "zahra-github-failure-"));
    tempDirs.push(root);
    const localSite: SiteConfig = {
      ...site,
      github: { ...site.github, cacheFile: "github-cache.json" },
    };
    globalThis.fetch = vi.fn(
      async () => new Response("error", { status: 500 }),
    ) as unknown as typeof fetch;
    await expect(fetchGithubCache(localSite, root, "token")).rejects.toThrow(
      /GitHub API request failed for octo\/repo-a: HTTP 500/,
    );
    expect(() => readFileSync(join(root, "github-cache.json"), "utf8")).toThrow();

    // A successful fetch writes the cache once; a later failed refresh keeps it intact.
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/languages")) {
        return new Response(JSON.stringify({ TypeScript: 100 }), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          full_name: "octo/repo-a",
          html_url: "https://github.com/octo/repo-a",
          description: null,
          homepage: null,
          topics: [],
          language: "TypeScript",
          languages_url: "https://api.github.com/repos/octo/repo-a/languages",
          updated_at: null,
          archived: false,
          fork: false,
        }),
        { status: 200 },
      );
    }) as unknown as typeof fetch;
    await fetchGithubCache(
      { ...localSite, github: { ...localSite.github, selectedRepositories: ["repo-a"] } },
      root,
    );
    const before = readFileSync(join(root, "github-cache.json"), "utf8");
    globalThis.fetch = vi.fn(
      async () => new Response("down", { status: 503 }),
    ) as unknown as typeof fetch;
    await expect(
      fetchGithubCache(
        { ...localSite, github: { ...localSite.github, selectedRepositories: ["repo-a"] } },
        root,
      ),
    ).rejects.toThrow(/HTTP 503/);
    expect(readFileSync(join(root, "github-cache.json"), "utf8")).toBe(before);
  });
});
