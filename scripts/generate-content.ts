import { resolveFeatures } from "../src/config/features";
import { resolveSiteConfig } from "../src/config/site";
import { getRuntimePaths } from "./lib/paths";
import { runContentBuild } from "./lib/content-pipeline";

const run = (): void => {
  const paths = getRuntimePaths();
  const site = resolveSiteConfig(paths.fixture);
  const features = resolveFeatures(paths.fixture);
  const result = runContentBuild({
    rootDir: paths.rootDir,
    contentDir: paths.contentDir,
    publicSourceDir: paths.publicSourceDir,
    fixturePublicDir: paths.fixturePublicDir,
    sitePublicDir: paths.sitePublicDir,
    generatedDir: paths.generatedDir,
    fixture: paths.fixture,
    site,
    features,
  });
  if (result.buildInfo.fixture) {
    console.log("[content] Fixture mode is enabled: generated files are test-only.");
  }
};

try {
  run();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
