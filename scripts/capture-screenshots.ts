import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "@playwright/test";
import { getRuntimePaths } from "./lib/paths";

type Theme = "light" | "dark";
type Viewport = { name: "desktop" | "mobile" | "tablet" | "wide"; width: number; height: number };

interface Shot {
  name: string;
  path: string;
  theme: Theme;
  viewport: Viewport;
}

const DESKTOP: Viewport = { name: "desktop", width: 1440, height: 1000 };
const MOBILE: Viewport = { name: "mobile", width: 390, height: 844 };
const TABLET: Viewport = { name: "tablet", width: 768, height: 1024 };
const WIDE: Viewport = { name: "wide", width: 1920, height: 1080 };

const shotsForProduction = (): Shot[] => [
  {
    name: "production-home-photo-free-light-desktop",
    path: "/",
    theme: "light",
    viewport: DESKTOP,
  },
  { name: "production-home-photo-free-dark-desktop", path: "/", theme: "dark", viewport: DESKTOP },
  { name: "production-home-photo-free-light-mobile", path: "/", theme: "light", viewport: MOBILE },
  { name: "production-home-photo-free-dark-mobile", path: "/", theme: "dark", viewport: MOBILE },
  { name: "production-home-photo-free-light-tablet", path: "/", theme: "light", viewport: TABLET },
  { name: "production-home-photo-free-light-wide", path: "/", theme: "light", viewport: WIDE },
  { name: "production-home-fa-light-desktop", path: "/fa/", theme: "light", viewport: DESKTOP },
  { name: "production-home-fa-dark-mobile", path: "/fa/", theme: "dark", viewport: MOBILE },
  { name: "production-about-light-desktop", path: "/about/", theme: "light", viewport: DESKTOP },
  {
    name: "production-about-fa-dark-desktop",
    path: "/fa/about/",
    theme: "dark",
    viewport: DESKTOP,
  },
  {
    name: "production-projects-empty-light-desktop",
    path: "/projects/",
    theme: "light",
    viewport: DESKTOP,
  },
  { name: "production-career-light-desktop", path: "/career/", theme: "light", viewport: DESKTOP },
  {
    name: "production-experience-empty-dark-desktop",
    path: "/experience/",
    theme: "dark",
    viewport: DESKTOP,
  },
  {
    name: "production-education-empty-light-desktop",
    path: "/education/",
    theme: "light",
    viewport: DESKTOP,
  },
  {
    name: "production-skills-empty-light-desktop",
    path: "/skills/",
    theme: "light",
    viewport: DESKTOP,
  },
  { name: "production-resume-light-desktop", path: "/resume/", theme: "light", viewport: DESKTOP },
  {
    name: "production-contact-empty-dark-desktop",
    path: "/contact/",
    theme: "dark",
    viewport: DESKTOP,
  },
  {
    name: "production-404-light-desktop",
    path: "/does-not-exist/",
    theme: "light",
    viewport: DESKTOP,
  },
  {
    name: "production-privacy-fa-light-desktop",
    path: "/fa/privacy/",
    theme: "light",
    viewport: DESKTOP,
  },
];

const shotsForFixture = (): Shot[] => [
  { name: "fixture-home-portrait-light-desktop", path: "/", theme: "light", viewport: DESKTOP },
  { name: "fixture-home-portrait-dark-desktop", path: "/", theme: "dark", viewport: DESKTOP },
  { name: "fixture-home-portrait-light-mobile", path: "/", theme: "light", viewport: MOBILE },
  { name: "fixture-home-portrait-dark-mobile", path: "/", theme: "dark", viewport: MOBILE },
  {
    name: "fixture-home-fa-portrait-light-desktop",
    path: "/fa/",
    theme: "light",
    viewport: DESKTOP,
  },
  { name: "fixture-home-fa-portrait-dark-desktop", path: "/fa/", theme: "dark", viewport: DESKTOP },
  { name: "fixture-projects-light-desktop", path: "/projects/", theme: "light", viewport: DESKTOP },
  { name: "fixture-projects-dark-mobile", path: "/projects/", theme: "dark", viewport: MOBILE },
  {
    name: "fixture-project-detail-light-desktop",
    path: "/projects/focus-board/",
    theme: "light",
    viewport: DESKTOP,
  },
  {
    name: "fixture-project-detail-dark-desktop",
    path: "/projects/quality-checklist/",
    theme: "dark",
    viewport: DESKTOP,
  },
  {
    name: "fixture-project-fa-light-desktop",
    path: "/fa/projects/focus-board/",
    theme: "light",
    viewport: DESKTOP,
  },
  { name: "fixture-journal-light-desktop", path: "/journal/", theme: "light", viewport: DESKTOP },
  {
    name: "fixture-journal-fa-dark-desktop",
    path: "/fa/journal/",
    theme: "dark",
    viewport: DESKTOP,
  },
  {
    name: "fixture-article-light-desktop",
    path: "/journal/understanding-software-testing/",
    theme: "light",
    viewport: DESKTOP,
  },
  {
    name: "fixture-article-dark-desktop",
    path: "/journal/understanding-software-testing/",
    theme: "dark",
    viewport: DESKTOP,
  },
  {
    name: "fixture-article-fa-light-desktop",
    path: "/fa/journal/understanding-software-testing/",
    theme: "light",
    viewport: DESKTOP,
  },
  {
    name: "fixture-article-light-mobile",
    path: "/journal/understanding-software-testing/",
    theme: "light",
    viewport: MOBILE,
  },
  {
    name: "fixture-bookshelf-light-desktop",
    path: "/bookshelf/",
    theme: "light",
    viewport: DESKTOP,
  },
  {
    name: "fixture-book-detail-light-desktop",
    path: "/bookshelf/the-quiet-workshop/",
    theme: "light",
    viewport: DESKTOP,
  },
  {
    name: "fixture-beyond-code-light-desktop",
    path: "/beyond-code/",
    theme: "light",
    viewport: DESKTOP,
  },
  {
    name: "fixture-beyond-code-fa-dark-mobile",
    path: "/fa/beyond-code/",
    theme: "dark",
    viewport: MOBILE,
  },
  { name: "fixture-resume-light-desktop", path: "/resume/", theme: "light", viewport: DESKTOP },
  { name: "fixture-skills-light-desktop", path: "/skills/", theme: "light", viewport: DESKTOP },
  { name: "fixture-career-light-desktop", path: "/career/", theme: "light", viewport: DESKTOP },
  { name: "fixture-about-light-desktop", path: "/about/", theme: "light", viewport: DESKTOP },
];

const shotsForSubpath = (): Shot[] => [
  { name: "subpath-home-light-desktop", path: "", theme: "light", viewport: DESKTOP },
  { name: "subpath-about-dark-mobile", path: "about/", theme: "dark", viewport: MOBILE },
  { name: "subpath-home-fa-light-desktop", path: "fa/", theme: "light", viewport: DESKTOP },
];

interface TargetConfig {
  key: "production" | "fixture" | "subpath";
  distDir: string;
  port: number;
  basePath: string;
  shots: Shot[];
}

const rootDir = getRuntimePaths().rootDir;
const outDir = join(rootDir, "docs", "screenshots");
const tsxBin = join(rootDir, "node_modules", ".bin", "tsx");
const serverScript = join(rootDir, "scripts", "serve-static.ts");
const children: ChildProcess[] = [];

const waitForServer = async (url: string): Promise<void> => {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // server still starting
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`Timed out waiting for ${url}`);
};

const ensureServer = async (target: TargetConfig): Promise<void> => {
  const base = target.basePath === "/" ? "/" : target.basePath;
  const baseUrl = `http://127.0.0.1:${target.port}${base}`;
  try {
    const existing = await fetch(baseUrl);
    if (existing.ok) return;
  } catch {
    // not running
  }
  const child = spawn(
    tsxBin,
    [serverScript, target.distDir, String(target.port), target.basePath],
    {
      cwd: rootDir,
      stdio: "ignore",
    },
  );
  children.push(child);
  await waitForServer(baseUrl);
};

const captureShot = async (browser: Browser, target: TargetConfig, shot: Shot): Promise<string> => {
  const context = await browser.newContext({
    viewport: { width: shot.viewport.width, height: shot.viewport.height },
    colorScheme: shot.theme,
    reducedMotion: "reduce",
    deviceScaleFactor: 1,
  });
  await context.addInitScript((theme: Theme) => {
    try {
      window.localStorage.setItem("zahra-theme", theme);
    } catch {
      // ignore
    }
  }, shot.theme);
  const page: Page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const prefix = target.basePath === "/" ? "" : target.basePath;
  const url = `http://127.0.0.1:${target.port}${prefix}${shot.path}`;
  const response = await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(250);
  const filePath = join(outDir, `${shot.name}.png`);
  await page.screenshot({ path: filePath, fullPage: true, animations: "disabled" });
  const status = response?.status() ?? 0;
  if (errors.length > 0)
    console.warn(`[screenshots] page errors on ${shot.name}: ${errors.join(" | ")}`);
  await context.close();
  return `${shot.name}.png (HTTP ${status}, ${shot.viewport.width}×${shot.viewport.height}, ${shot.theme})`;
};

const main = async (): Promise<void> => {
  const onlyArg = process.argv.find((arg) => arg.startsWith("--only="));
  const only = onlyArg?.slice("--only=".length);
  const allTargets: TargetConfig[] = [
    { key: "production", distDir: "dist", port: 4174, basePath: "/", shots: shotsForProduction() },
    {
      key: "fixture",
      distDir: "dist-fixture",
      port: 4176,
      basePath: "/",
      shots: shotsForFixture(),
    },
    {
      key: "subpath",
      distDir: "dist-subpath",
      port: 4180,
      basePath: "/zahra-portfolio/",
      shots: shotsForSubpath(),
    },
  ];
  const targets = allTargets.filter(
    (target) => (!only || target.key === only) && existsSync(join(rootDir, target.distDir)),
  );

  if (targets.length === 0) {
    console.error("No built targets found. Run pnpm build, build:fixture, or build:subpath first.");
    process.exitCode = 1;
    return;
  }
  mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const manifestLines: string[] = [];
  try {
    for (const target of targets) {
      await ensureServer(target);
      console.log(`[screenshots] Capturing ${target.shots.length} ${target.key} screenshots...`);
      for (const shot of target.shots) {
        manifestLines.push(await captureShot(browser, target, shot));
        console.log(`  ✓ ${shot.name}.png`);
      }
    }
  } finally {
    await browser.close();
    for (const child of children) child.kill("SIGTERM");
  }
  const { writeFileSync } = await import("node:fs");
  writeFileSync(join(outDir, "index.txt"), `${manifestLines.join("\n")}\n`);
  console.log(`[screenshots] Wrote ${manifestLines.length} screenshots to docs/screenshots/`);
};

main().catch((error: unknown) => {
  console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
  for (const child of children) child.kill("SIGTERM");
  process.exitCode = 1;
});
