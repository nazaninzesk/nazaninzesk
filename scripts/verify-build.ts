import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { resolveFeatures } from "../src/config/features";
import { resolveSiteConfig } from "../src/config/site";
import type { ContentManifest } from "../src/content/types";
import { getRuntimePaths } from "./lib/paths";
import { BuildVerificationError, verifyBuildOutputs } from "./lib/verify";

try {
  const paths = getRuntimePaths();
  const features = resolveFeatures(paths.fixture);
  const site = resolveSiteConfig(paths.fixture);
  const manifestPath = join(paths.generatedDir, "content-manifest.json");
  if (!existsSync(manifestPath)) {
    throw new Error("Generated content manifest is missing. Run pnpm content:build first.");
  }
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as ContentManifest;
  const result = verifyBuildOutputs({
    rootDir: paths.rootDir,
    outDir: paths.outDir,
    manifest,
    features,
    siteUrl: paths.siteUrl,
    basePath: paths.basePath,
    fixture: paths.fixture,
    contact: site.contact,
  });
  console.log(
    `[verify:build] OK — ${result.routes} routes, ${result.htmlFiles} HTML files, ${result.checkedReferences} internal/CSS references checked${result.warnings.length ? `, ${result.warnings.length} warning(s)` : ""}.`,
  );
  for (const warning of result.warnings) console.warn(`[verify:build] Warning: ${warning}`);
} catch (error) {
  if (error instanceof BuildVerificationError) console.error(error.message);
  else console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
