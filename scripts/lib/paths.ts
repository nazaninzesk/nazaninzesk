import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeBasePath, normalizeSiteUrl } from "../../src/lib/url";

export const projectRoot = resolve(fileURLToPath(new URL("../..", import.meta.url)));

export interface RuntimePaths {
  fixture: boolean;
  rootDir: string;
  contentDir: string;
  publicSourceDir: string;
  fixturePublicDir: string;
  sitePublicDir: string;
  generatedDir: string;
  outDir: string;
  cacheDir: string;
  basePath: string;
  siteUrl: string;
}

export const getRuntimePaths = (env: NodeJS.ProcessEnv = process.env): RuntimePaths => {
  const fixture = env.PORTFOLIO_FIXTURE === "1";
  const outDirName = env.OUT_DIR ?? (fixture ? "dist-fixture" : "dist");
  return {
    fixture,
    rootDir: projectRoot,
    contentDir: join(projectRoot, fixture ? "tests/fixtures/content" : "content"),
    publicSourceDir: join(projectRoot, "public"),
    fixturePublicDir: join(projectRoot, "tests/fixtures/public"),
    sitePublicDir: join(projectRoot, ".site-public"),
    generatedDir: join(projectRoot, "src/generated"),
    outDir: resolve(projectRoot, outDirName),
    cacheDir: join(projectRoot, ".cache"),
    basePath: normalizeBasePath(env.BASE_PATH ?? "/"),
    siteUrl: normalizeSiteUrl(env.SITE_URL ?? "https://example.com"),
  };
};
