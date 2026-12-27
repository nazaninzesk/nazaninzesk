// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { resolveFeatures, type FeatureFlags } from "../../src/config/features";
import { baseSiteConfig, type SiteConfig } from "../../src/config/site";
import {
  ContentValidationError,
  runContentBuild,
  type ContentBuildOptions,
} from "../../scripts/lib/content-pipeline";

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const writeFile = (root: string, relativePath: string, content: string): void => {
  const target = join(root, relativePath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
};

const profileMd = (locale: "en" | "fa"): string =>
  [
    "---",
    "locale: " + locale,
    'title: "Software Engineer"',
    'eyebrow: "Hello"',
    'summary: "An early-career software engineer building a clear portfolio of work."',
    'updatedAt: "2026-12-01"',
    "---",
    "",
  ].join("\n");

const pageMdx = (locale: "en" | "fa", slug: string, title: string, body = "Body text."): string =>
  [
    "---",
    'title: "' + title + '"',
    'description: "A valid descriptive sentence for the ' + slug + ' page."',
    "locale: " + locale,
    'translationKey: "' + slug + '"',
    "draft: false",
    "---",
    "",
    body,
    "",
  ].join("\n");

const projectMdx = (options: {
  dirSlug: string;
  locale?: "en" | "fa";
  slug?: string;
  translationKey?: string;
  title?: string;
  draft?: boolean;
  cover?: string | null;
  body?: string;
}): string => {
  const locale = options.locale ?? "en";
  const slug = options.slug ?? options.dirSlug;
  return [
    "---",
    'title: "' + (options.title ?? "Alpha Project") + '"',
    'slug: "' + slug + '"',
    'description: "A detailed project description used for automated pipeline tests."',
    "locale: " + locale,
    'translationKey: "' + (options.translationKey ?? slug) + '"',
    'category: "development"',
    'status: "completed"',
    'projectType: "personal"',
    "featured: true",
    "featuredOrder: 1",
    "draft: " + (options.draft === true),
    "cover: " + (options.cover ? '"' + options.cover + '"' : "null"),
    'technologies: ["TypeScript"]',
    'repository: "https://example.com/repo"',
    "demo: null",
    "githubRepo: null",
    "---",
    "",
    "## Overview",
    "",
    options.body ?? "A short project body.",
    "",
  ].join("\n");
};

const journalMdx = (options: {
  dirSlug: string;
  locale?: "en" | "fa";
  slug?: string;
  translationKey?: string;
  title?: string;
  draft?: boolean;
  publishedAt?: string;
  cover?: string | null;
  body?: string;
}): string => {
  const locale = options.locale ?? "en";
  const slug = options.slug ?? options.dirSlug;
  return [
    "---",
    'title: "' + (options.title ?? "Understanding Testing") + '"',
    'slug: "' + slug + '"',
    'description: "A useful article description for pipeline validation tests."',
    'excerpt: "A short excerpt for cards."',
    "locale: " + locale,
    'translationKey: "' + (options.translationKey ?? slug) + '"',
    'publishedAt: "' + (options.publishedAt ?? "2026-12-01") + '"',
    "updatedAt: null",
    'category: "software-testing"',
    "tags:",
    "  - testing",
    "  - learning",
    "draft: " + (options.draft === true),
    "featured: false",
    "cover: " + (options.cover ? '"' + options.cover + '"' : "null"),
    "---",
    "",
    options.body ??
      "Intro paragraph about testing.\n\n## Overview\n\nBody paragraph.\n\n## Details\n\nMore details.",
    "",
  ].join("\n");
};

interface BaseProject {
  root: string;
  run: (overrides?: {
    site?: Partial<SiteConfig>;
    features?: Partial<FeatureFlags>;
    now?: Date;
    write?: boolean;
  }) => ReturnType<typeof runContentBuild>;
}

const createBaseProject = (): BaseProject => {
  const root = mkdtempSync(join(tmpdir(), "zahra-pipeline-test-"));
  tempDirs.push(root);
  writeFile(root, "public/og.png", "png");
  writeFile(root, "content/profile/en.md", profileMd("en"));
  writeFile(root, "content/profile/fa.md", profileMd("fa"));
  writeFile(root, "content/pages/about/en.mdx", pageMdx("en", "about", "About"));
  writeFile(root, "content/pages/about/fa.mdx", pageMdx("fa", "about", "درباره"));
  writeFile(root, "content/pages/privacy/en.mdx", pageMdx("en", "privacy", "Privacy"));
  writeFile(root, "content/pages/privacy/fa.mdx", pageMdx("fa", "privacy", "حریم خصوصی"));
  writeFile(
    root,
    "content/skills/skills.json",
    JSON.stringify({ version: 1, coreSkills: [], categories: [] }),
  );
  return {
    root,
    run: (overrides = {}) => {
      const options: ContentBuildOptions = {
        rootDir: root,
        contentDir: join(root, "content"),
        publicSourceDir: join(root, "public"),
        sitePublicDir: join(root, ".site-public"),
        generatedDir: join(root, "src", "generated"),
        fixture: false,
        site: { ...baseSiteConfig, ogImage: "/og.png", ...overrides.site },
        features: { ...resolveFeatures(false), ...overrides.features },
        now: overrides.now ?? new Date("2026-12-16T12:00:00.000Z"),
        write: overrides.write ?? false,
        quiet: true,
      };
      return runContentBuild(options);
    },
  };
};

const expectValidationError = (action: () => unknown): ContentValidationError => {
  try {
    action();
  } catch (error) {
    expect(error).toBeInstanceOf(ContentValidationError);
    return error as ContentValidationError;
  }
  throw new Error("Expected content validation to fail.");
};

describe("content discovery and publishing", () => {
  it("discovers MD and MDX entries, filters drafts and scheduled posts, and resolves assets", () => {
    const base = createBaseProject();
    writeFile(
      base.root,
      "content/projects/alpha/en.mdx",
      projectMdx({
        dirSlug: "alpha",
        cover: "./assets/cover.svg",
        body: "See the [project page](/projects/alpha/).",
      }),
    );
    writeFile(
      base.root,
      "content/projects/alpha/fa.mdx",
      projectMdx({ dirSlug: "alpha", locale: "fa", title: "پروژه آلفا" }),
    );
    writeFile(base.root, "content/projects/alpha/assets/cover.svg", "<svg />");
    writeFile(base.root, "content/projects/alpha/assets/extra.txt", "asset");
    writeFile(
      base.root,
      "content/projects/draft-project/en.mdx",
      projectMdx({ dirSlug: "draft-project", draft: true }),
    );
    writeFile(base.root, "content/projects/draft-project/assets/draft.txt", "draft");
    writeFile(
      base.root,
      "content/journal/understanding/en.mdx",
      journalMdx({ dirSlug: "understanding", cover: null }),
    );
    writeFile(
      base.root,
      "content/journal/future/en.mdx",
      journalMdx({
        dirSlug: "future",
        title: "Future Article",
        publishedAt: "2027-01-01",
      }),
    );
    writeFile(
      base.root,
      "content/journal/draft-article/en.mdx",
      journalMdx({ dirSlug: "draft-article", draft: true }),
    );

    const result = base.run({
      features: { journal: true },
      write: true,
    });

    expect(result.manifest.projects.map((project) => [project.locale, project.slug])).toEqual([
      ["en", "alpha"],
      ["fa", "alpha"],
    ]);
    const enProject = result.manifest.projects[0];
    expect(enProject?.cover).toBe("/content-assets/projects/en/alpha/assets/cover.svg");
    expect(enProject?.assetBase).toBe("/content-assets/projects/en/alpha/");
    expect(result.manifest.projects[1]?.cover).toBeNull();

    expect(result.manifest.journal).toHaveLength(1);
    const article = result.manifest.journal[0];
    expect(article?.slug).toBe("understanding");
    expect(article?.readingTime).toBeGreaterThanOrEqual(1);
    expect(article?.headings.map((heading) => heading.id)).toEqual(["overview", "details"]);
    expect(article?.excerpt).toBe("A short excerpt for cards.");
    expect(result.counts.drafts).toBe(2);
    expect(result.counts.scheduled).toBe(1);
    expect(result.counts.assetsCopied).toBe(4);

    expect(
      existsSync(join(base.root, ".site-public/content-assets/projects/en/alpha/assets/cover.svg")),
    ).toBe(true);
    expect(
      existsSync(join(base.root, ".site-public/content-assets/projects/en/alpha/assets/extra.txt")),
    ).toBe(true);
    expect(
      existsSync(join(base.root, ".site-public/content-assets/projects/en/draft-project")),
    ).toBe(false);
    expect(existsSync(join(base.root, ".site-public/content-assets/journal/en/future"))).toBe(
      false,
    );

    const modulesSource = readFileSync(join(base.root, "src/generated/content-modules.ts"), "utf8");
    expect(modulesSource).toContain('"projects:en:alpha"');
    expect(modulesSource).toContain('"projects:fa:alpha"');
    expect(modulesSource).toContain('"journal:en:understanding"');
    expect(modulesSource).not.toContain("draft-project");
    expect(modulesSource).not.toContain("draft-article");
    expect(modulesSource).not.toContain("future");
    const generatedManifest = readFileSync(
      join(base.root, "src/generated/content-manifest.json"),
      "utf8",
    );
    expect(generatedManifest).not.toContain("Future Article");
    expect(generatedManifest).not.toContain("draft-project");
    const environment = JSON.parse(
      readFileSync(join(base.root, "src/generated/build-info.json"), "utf8"),
    ) as { fixture: boolean };
    expect(environment.fixture).toBe(false);
  });

  it("derives excerpts and reading time when frontmatter leaves them optional", () => {
    const base = createBaseProject();
    const body = "## First idea\n\n" + "Testing behaviour keeps promises visible. ".repeat(12);
    writeFile(
      base.root,
      "content/journal/derived/en.mdx",
      journalMdx({ dirSlug: "derived", body }).replace(
        'excerpt: "A short excerpt for cards."',
        "excerpt: null",
      ),
    );
    const result = base.run({ features: { journal: true } });
    const article = result.manifest.journal[0];
    expect(article?.excerpt?.length).toBeGreaterThan(40);
    expect(article?.excerpt?.startsWith("First idea Testing behaviour")).toBe(true);
    expect(article?.readingTime).toBeGreaterThanOrEqual(1);
    expect(article?.headings).toEqual([{ id: "first-idea", text: "First idea", level: 2 }]);
  });
});

describe("validation and error messages", () => {
  it("reports invalid frontmatter with the affected file path and field", () => {
    const base = createBaseProject();
    writeFile(
      base.root,
      "content/projects/broken/en.mdx",
      projectMdx({ dirSlug: "broken" })
        .replace(
          'description: "A detailed project description used for automated pipeline tests."',
          "",
        )
        .replace('status: "completed"', 'status: "unknown"'),
    );
    const error = expectValidationError(() => base.run());
    const fileIssues = error.issues.filter(
      (issue) => issue.file === "content/projects/broken/en.mdx",
    );
    expect(fileIssues.length).toBeGreaterThanOrEqual(2);
    expect(fileIssues.some((issue) => /description/.test(issue.message))).toBe(true);
    expect(fileIssues.some((issue) => /status/.test(issue.message))).toBe(true);
    expect(error.message).toContain("content/projects/broken/en.mdx");
  });

  it("detects duplicate slugs and duplicate translation keys", () => {
    const base = createBaseProject();
    writeFile(
      base.root,
      "content/projects/one/en.mdx",
      projectMdx({ dirSlug: "one", slug: "shared" }),
    );
    writeFile(
      base.root,
      "content/projects/two/en.mdx",
      projectMdx({ dirSlug: "two", slug: "shared" }),
    );
    writeFile(
      base.root,
      "content/projects/three/en.mdx",
      projectMdx({ dirSlug: "three", translationKey: "same-key" }),
    );
    writeFile(
      base.root,
      "content/projects/four/en.mdx",
      projectMdx({ dirSlug: "four", translationKey: "same-key" }),
    );
    const error = expectValidationError(() => base.run());
    expect(error.issues.some((issue) => /Duplicate slug "shared"/.test(issue.message))).toBe(true);
    expect(
      error.issues.some((issue) => /Duplicate translationKey "same-key"/.test(issue.message)),
    ).toBe(true);
    const slugIssue = error.issues.find((issue) => /Duplicate slug/.test(issue.message));
    expect(slugIssue?.file).toContain("content/projects/one/en.mdx");
    expect(slugIssue?.file).toContain("content/projects/two/en.mdx");
  });

  it("requires published profiles, about, and privacy pages in both locales", () => {
    const base = createBaseProject();
    rmSync(join(base.root, "content/profile/fa.md"));
    writeFile(
      base.root,
      "content/pages/privacy/fa.mdx",
      pageMdx("fa", "privacy", "حریم خصوصی", "").replace("draft: false", "draft: true"),
    );
    const error = expectValidationError(() => base.run());
    expect(
      error.issues.some((issue) =>
        /Missing required published profile for locale "fa"/.test(issue.message),
      ),
    ).toBe(true);
    expect(
      error.issues.some((issue) =>
        /Missing required published page "privacy" for locale "fa"/.test(issue.message),
      ),
    ).toBe(true);
  });

  it("validates dates, URL schemes, and schemas at the content boundary", () => {
    const base = createBaseProject();
    writeFile(
      base.root,
      "content/experience/bad-role/en.md",
      [
        "---",
        "locale: en",
        'translationKey: "bad-role"',
        'position: "Intern"',
        'organization: "Example"',
        'employmentType: "internship"',
        'startDate: "2026-09"',
        'endDate: "2026-02"',
        "current: true",
        'description: "A sufficiently long description for the experience entry."',
        "draft: false",
        "---",
      ].join("\n"),
    );
    const error = expectValidationError(() => base.run());
    const roleIssues = error.issues.filter(
      (issue) => issue.file === "content/experience/bad-role/en.md",
    );
    expect(roleIssues.some((issue) => /endDate cannot be earlier/.test(issue.message))).toBe(true);
    expect(
      roleIssues.some((issue) => /Leave endDate empty when current is true/.test(issue.message)),
    ).toBe(true);
  });

  it("rejects invalid local asset paths and missing files", () => {
    const base = createBaseProject();
    writeFile(
      base.root,
      "content/projects/missing-cover/en.mdx",
      projectMdx({ dirSlug: "missing-cover", cover: "./assets/missing.svg" }),
    );
    let error = expectValidationError(() => base.run());
    expect(
      error.issues.some((issue) =>
        /cover: file "\.\/assets\/missing.svg" was not found/.test(issue.message),
      ),
    ).toBe(true);

    writeFile(
      base.root,
      "content/projects/missing-cover/en.mdx",
      projectMdx({ dirSlug: "missing-cover", cover: "../outside.svg" }),
    );
    error = expectValidationError(() => base.run());
    expect(
      error.issues.some((issue) => /relative assets must live under assets/.test(issue.message)),
    ).toBe(true);
  });

  it("validates internal links against published routes and public assets", () => {
    const base = createBaseProject();
    writeFile(
      base.root,
      "content/projects/good/en.mdx",
      projectMdx({
        dirSlug: "good",
        body: "Links: [self](/projects/good/), [home](/), [external](https://example.com), [asset](/og.png), [anchor](#overview).",
      }),
    );
    expect(() => base.run()).not.toThrow();

    writeFile(
      base.root,
      "content/projects/bad/en.mdx",
      projectMdx({ dirSlug: "bad", body: "A [broken link](/missing-route/) in the body." }),
    );
    let error = expectValidationError(() => base.run());
    expect(
      error.issues.some(
        (issue) =>
          issue.file === "content/projects/bad/en.mdx" && issue.message.includes("/missing-route/"),
      ),
    ).toBe(true);

    rmSync(join(base.root, "content/projects/bad"), { recursive: true, force: true });
    writeFile(
      base.root,
      "content/pages/about/en.mdx",
      pageMdx("en", "about", "About", "Hidden feature link: [journal](/journal/)."),
    );
    error = expectValidationError(() => base.run());
    expect(error.issues.some((issue) => issue.message.includes("/journal/"))).toBe(true);
  });
});

describe("brand assets, warnings, and site configuration", () => {
  it("renders the photo-free fallback when an enabled portrait photo is invalid", () => {
    const base = createBaseProject();
    const noSource = base.run({
      site: {
        portrait: { mode: "photo", src: null, alt: { en: "Approved", fa: "تأییدشده" } },
      },
    });
    expect(noSource.brandAssets.portrait.available).toBe(false);
    expect(noSource.warnings.some((warning) => /portrait.src is empty/.test(warning))).toBe(true);

    const missingFile = base.run({
      site: {
        portrait: {
          mode: "photo",
          src: "/images/portrait.webp",
          alt: { en: "Approved", fa: "تأییدشده" },
        },
      },
    });
    expect(missingFile.brandAssets.portrait.available).toBe(false);
    expect(missingFile.warnings.some((warning) => /Portrait asset not found/.test(warning))).toBe(
      true,
    );

    writeFile(base.root, "public/images/portrait.webp", "webp");
    const missingAlt = base.run({
      site: { portrait: { mode: "photo", src: "/images/portrait.webp", alt: null } },
    });
    expect(missingAlt.brandAssets.portrait.available).toBe(false);
    expect(missingAlt.warnings.some((warning) => /requires alt text/.test(warning))).toBe(true);

    const available = base.run({
      site: {
        portrait: {
          mode: "photo",
          src: "/images/portrait.webp",
          alt: { en: "Approved", fa: "تأییدشده" },
        },
      },
    });
    expect(available.brandAssets.portrait).toEqual({
      available: true,
      url: "/images/portrait.webp",
    });
    expect(available.warnings.some((warning) => /Portrait/.test(warning))).toBe(false);
  });

  it("activates the built-in neutral portrait placeholder with a single mode switch", () => {
    const base = createBaseProject();
    const missing = base.run({
      site: { portrait: { mode: "placeholder", src: null, alt: null } },
    });
    expect(missing.brandAssets.portrait.available).toBe(false);
    expect(
      missing.warnings.some((warning) => /Portrait placeholder asset not found/.test(warning)),
    ).toBe(true);

    writeFile(base.root, "public/images/portrait-placeholder.svg", "<svg/>");
    const available = base.run({
      site: { portrait: { mode: "placeholder", src: null, alt: null } },
    });
    expect(available.brandAssets.portrait).toEqual({
      available: true,
      url: "/images/portrait-placeholder.svg",
    });
    expect(available.warnings.some((warning) => /Portrait/.test(warning))).toBe(false);
  });

  it("validates logo, resume PDF, and Open Graph assets independently", () => {
    const base = createBaseProject();
    const missing = base.run({
      site: {
        logo: { enabled: true, src: "/images/logo.svg", alt: { en: "Name", fa: "نام" } },
        resumePdf: { enabled: true, src: "/documents/resume.pdf" },
      },
    });
    expect(missing.brandAssets.logo.available).toBe(false);
    expect(missing.brandAssets.resumePdf.available).toBe(false);
    expect(missing.warnings.some((warning) => /Logo asset not found/.test(warning))).toBe(true);
    expect(
      missing.warnings.some((warning) =>
        /Resume PDF is enabled but the file was not found/.test(warning),
      ),
    ).toBe(true);

    writeFile(base.root, "public/images/logo.svg", "<svg />");
    writeFile(base.root, "public/documents/resume.pdf", "%PDF-1.4");
    const present = base.run({
      site: {
        logo: { enabled: true, src: "/images/logo.svg", alt: { en: "Name", fa: "نام" } },
        resumePdf: { enabled: true, src: "/documents/resume.pdf" },
      },
    });
    expect(present.brandAssets.logo.available).toBe(true);
    expect(present.brandAssets.resumePdf.available).toBe(true);
  });

  it("rejects unsafe site configuration values", () => {
    const base = createBaseProject();
    let error = expectValidationError(() =>
      base.run({ site: { contact: { ...baseSiteConfig.contact, github: "github.com/example" } } }),
    );
    expect(
      error.issues.some((issue) => /contact.github must be an absolute/.test(issue.message)),
    ).toBe(true);
    error = expectValidationError(() => base.run({ features: { analytics: true } }));
    expect(
      error.issues.some((issue) =>
        /Analytics is intentionally not implemented/.test(issue.message),
      ),
    ).toBe(true);
    error = expectValidationError(() => base.run({ features: { contactForm: true } }));
    expect(
      error.issues.some((issue) =>
        /contactForm.endpoint and contactForm.providerName/.test(issue.message),
      ),
    ).toBe(true);
  });
});

describe("scheduled publication", () => {
  it("publishes a journal article only on or after its publication date", () => {
    const base = createBaseProject();
    writeFile(
      base.root,
      "content/journal/on-time/en.mdx",
      journalMdx({ dirSlug: "on-time", publishedAt: "2026-12-16" }),
    );
    const before = base.run({
      features: { journal: true },
      now: new Date("2026-12-15T23:59:59.000Z"),
    });
    expect(before.manifest.journal).toHaveLength(0);
    expect(before.counts.scheduled).toBe(1);

    const onTime = base.run({
      features: { journal: true },
      now: new Date("2026-12-16T00:00:00.000Z"),
    });
    expect(onTime.manifest.journal).toHaveLength(1);
    expect(onTime.manifest.journal[0]?.slug).toBe("on-time");
    expect(onTime.counts.scheduled).toBe(0);
  });
});
