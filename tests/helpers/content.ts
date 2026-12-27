import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { resolveFeatures, type FeatureFlags } from "../../src/config/features";
import { resolveSiteConfig, type SiteConfig } from "../../src/config/site";
import type { BrandAssetsState, ContentManifest } from "../../src/content/types";
import { runContentBuild, type ContentBuildResult } from "../../scripts/lib/content-pipeline";

export type ContentMode = "production" | "fixture";

export interface TestContent {
  manifest: ContentManifest;
  brand: BrandAssetsState;
  features: FeatureFlags;
  site: SiteConfig;
  result: ContentBuildResult;
}

const cache = new Map<ContentMode, TestContent>();

/**
 * Runs the real content pipeline against a temporary public output directory.
 * This keeps tests independent from whichever build (production/fixture) ran last.
 */
export const getTestContent = (mode: ContentMode): TestContent => {
  const cached = cache.get(mode);
  if (cached) return cached;
  const rootDir = process.cwd();
  const tempRoot = mkdtempSync(join(tmpdir(), `zahra-portfolio-test-${mode}-`));
  const fixture = mode === "fixture";
  const site = resolveSiteConfig(fixture);
  const features = resolveFeatures(fixture);
  const result = runContentBuild({
    rootDir,
    contentDir: fixture ? join(rootDir, "tests", "fixtures", "content") : join(rootDir, "content"),
    publicSourceDir: join(rootDir, "public"),
    fixturePublicDir: fixture ? join(rootDir, "tests", "fixtures", "public") : undefined,
    sitePublicDir: join(tempRoot, "public"),
    generatedDir: join(tempRoot, "generated"),
    fixture,
    site,
    features,
    now: new Date("2026-12-16T12:00:00.000Z"),
    write: false,
    quiet: true,
  });
  const content: TestContent = {
    manifest: result.manifest,
    brand: result.brandAssets,
    features,
    site,
    result,
  };
  cache.set(mode, content);
  return content;
};
