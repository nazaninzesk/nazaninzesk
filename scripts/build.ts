import { rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { build as viteBuild } from "vite";
import { resolveFeatures } from "../src/config/features";
import { resolveSiteConfig } from "../src/config/site";
import { getRuntimePaths } from "./lib/paths";
import { runContentBuild } from "./lib/content-pipeline";
import { prerenderSite } from "./prerender";
import { writeStaticOutputs } from "./lib/static-output";
import { BuildVerificationError, verifyBuildOutputs } from "./lib/verify";
import { getAllRoutes } from "../src/lib/routing/route-manifest";

const main = async (): Promise<void> => {
  const paths = getRuntimePaths();
  const { fixture, rootDir, outDir, basePath, siteUrl } = paths;
  if (resolve(outDir) === resolve(rootDir)) {
    throw new Error("OUT_DIR must be a subdirectory of the project, not the project root.");
  }
  const site = resolveSiteConfig(fixture);
  const features = resolveFeatures(fixture);

  if (
    features.githubIntegration &&
    site.github.username &&
    site.github.selectedRepositories.length > 0
  ) {
    try {
      const { fetchGithubCache } = await import("./fetch-github");
      const cache = await fetchGithubCache(site, rootDir);
      if (cache) {
        console.log(
          `[github] Cached metadata for ${Object.keys(cache.repositories).length} selected repositories.`,
        );
      }
    } catch (error) {
      console.warn(
        `[github] Optional metadata refresh failed; continuing with cached/authored content. ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  const content = runContentBuild({
    rootDir,
    contentDir: paths.contentDir,
    publicSourceDir: paths.publicSourceDir,
    fixturePublicDir: paths.fixturePublicDir,
    sitePublicDir: paths.sitePublicDir,
    generatedDir: paths.generatedDir,
    fixture,
    site,
    features,
  });

  // Bundle the large Mermaid package only when published content uses it.
  process.env.INCLUDE_MERMAID = content.usesMermaid ? "1" : "0";

  rmSync(outDir, { recursive: true, force: true });
  await viteBuild({
    root: rootDir,
    configFile: join(rootDir, "vite.config.ts"),
    mode: fixture ? "fixture" : "production",
    logLevel: "warn",
  });

  const renderedRoutes = await prerenderSite({
    rootDir,
    outDir,
    manifest: content.manifest,
    features,
    basePath,
  });
  const routes = getAllRoutes(content.manifest, features);
  const staticOutputs = writeStaticOutputs({
    rootDir,
    outDir,
    manifest: content.manifest,
    features,
    routes,
    site,
    siteUrl,
    basePath,
  });

  const verification = verifyBuildOutputs({
    rootDir,
    outDir,
    manifest: content.manifest,
    features,
    siteUrl,
    basePath,
    fixture,
    contact: site.contact,
  });

  console.log(`[build] ${fixture ? "Fixture" : "Production"} build complete -> ${outDir}`);
  console.log(
    `[build] Prerendered ${renderedRoutes} routes; ${verification.htmlFiles} HTML files; ${verification.checkedReferences} internal/CSS references verified; sitemap, robots${staticOutputs.rssFiles.length ? `, RSS (${staticOutputs.rssFiles.join(", ")})` : ""}${staticOutputs.searchFiles.length ? `, search index (${staticOutputs.searchFiles.join(", ")})` : ""} generated.`,
  );
  for (const warning of content.warnings) console.warn(`[build] Warning: ${warning}`);
  for (const warning of verification.warnings) console.warn(`[build] Warning: ${warning}`);
};

main().catch((error: unknown) => {
  if (error instanceof BuildVerificationError) console.error(error.message);
  else console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
  process.exitCode = 1;
});
