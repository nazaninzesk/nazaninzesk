import { resolveFeatures } from "../src/config/features";
import { resolveSiteConfig } from "../src/config/site";
import { getRuntimePaths } from "./lib/paths";
import { runContentBuild } from "./lib/content-pipeline";

try {
  const paths = getRuntimePaths();
  const fixture = paths.fixture;
  const result = runContentBuild({
    rootDir: paths.rootDir,
    contentDir: paths.contentDir,
    publicSourceDir: paths.publicSourceDir,
    fixturePublicDir: paths.fixturePublicDir,
    sitePublicDir: paths.sitePublicDir,
    generatedDir: paths.generatedDir,
    fixture,
    site: resolveSiteConfig(fixture),
    features: resolveFeatures(fixture),
  });
  console.log(
    `[validate:content] OK — ${result.counts.profiles} profiles, ${result.counts.pages} pages, ${result.counts.projects} projects, ${result.counts.journal} articles, ${result.counts.skills} skills. ${result.warnings.length} warning(s).`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
