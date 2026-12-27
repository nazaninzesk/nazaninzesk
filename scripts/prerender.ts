import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { build as viteBuild } from "vite";
import type { FeatureFlags } from "../src/config/features";
import type { ContentManifest, Locale } from "../src/content/types";
import type { SeoMeta } from "../src/lib/seo/metadata";
import { getAllRoutes, routeToOutputFile } from "../src/lib/routing/route-manifest";
import { escapeHtml, renderSeoHead } from "../src/lib/seo/metadata";

const execFileAsync = promisify(execFile);

export interface PrerenderOptions {
  rootDir: string;
  outDir: string;
  manifest: ContentManifest;
  features: FeatureFlags;
  basePath: string;
}

interface WorkerResult {
  url: string;
  html: string;
  head: SeoMeta | null;
  locale?: Locale;
}

const findSsrEntry = (dir: string): string | null => {
  if (!existsSync(dir)) return null;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = findSsrEntry(fullPath);
      if (nested) return nested;
    } else if (/^entry-server\.(?:js|mjs)$/.test(entry.name)) {
      return fullPath;
    }
  }
  return null;
};

/**
 * Build-time static rendering. A separate production SSR bundle is compiled with
 * the same Vite/MDX config, then rendered in a fresh production Node process so
 * React, React DOM and React Router all come from one consistent build.
 */
export const prerenderSite = async (options: PrerenderOptions): Promise<number> => {
  const { rootDir, outDir, manifest, features, basePath } = options;
  const routes = getAllRoutes(manifest, features);
  const templatePath = join(outDir, "index.html");
  const template = readFileSync(templatePath, "utf8");
  const ssrOutDir = join(rootDir, ".ssr-build");
  const workerPath = fileURLToPath(new URL("./lib/ssr-worker.mjs", import.meta.url));

  try {
    rmSync(ssrOutDir, { recursive: true, force: true });
    await viteBuild({
      root: rootDir,
      configFile: join(rootDir, "vite.config.ts"),
      mode: "production",
      logLevel: "error",
      build: {
        ssr: "src/entry-server.tsx",
        outDir: ssrOutDir,
        emptyOutDir: true,
        copyPublicDir: false,
        minify: false,
      },
    });

    const entryFile = findSsrEntry(ssrOutDir);
    if (!entryFile) throw new Error("SSR build did not produce an entry-server bundle.");
    const urls = [...routes.map((route) => route.path), "/404/", "/fa/404/"];
    const inputFile = join(ssrOutDir, "routes.json");
    const outputFile = join(ssrOutDir, "results.json");
    writeFileSync(inputFile, JSON.stringify(urls));

    try {
      await execFileAsync(process.execPath, [workerPath, entryFile, inputFile, outputFile], {
        cwd: rootDir,
        env: { ...process.env, NODE_ENV: "production" },
        maxBuffer: 64 * 1024 * 1024,
      });
    } catch (error) {
      const stderr =
        typeof error === "object" && error !== null && "stderr" in error
          ? String((error as { stderr?: unknown }).stderr ?? "")
          : "";
      throw new Error(
        `SSR rendering worker failed.\n${stderr || (error instanceof Error ? error.message : String(error))}`,
        { cause: error },
      );
    }

    const results = JSON.parse(readFileSync(outputFile, "utf8")) as WorkerResult[];
    const templateWithHead = (head: SeoMeta, html: string): string => {
      let document = template;
      document = document.replace(
        /<html[^>]*>/,
        `<html lang="${head.locale === "fa" ? "fa" : "en"}" dir="${head.dir}">`,
      );
      if (!/<title>[\s\S]*?<\/title>/.test(document)) {
        throw new Error("Built index.html is missing a <title> element.");
      }
      document = document.replace(
        /<title>[\s\S]*?<\/title>/,
        () => `<title>${escapeHtml(head.title)}</title>`,
      );
      const headHtml = renderSeoHead(head, { includeTitle: false });
      if (!document.includes("</head>")) {
        throw new Error("Built index.html is missing </head>.");
      }
      document = document.replace("</head>", () => `${headHtml}\n</head>`);
      const rootMarker = '<div id="root"></div>';
      if (!document.includes(rootMarker)) {
        throw new Error("Built index.html is missing the #root marker.");
      }
      return document.replace(rootMarker, () => `<div id="root">${html}</div>`);
    };

    for (const route of routes) {
      const result = results.find((item) => item.url === route.path);
      if (!result || !result.head) {
        throw new Error(`Prerendering produced no result for route ${route.path}`);
      }
      const target = join(outDir, routeToOutputFile(route.path));
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, templateWithHead(result.head, result.html));
    }

    const notFound = results.find((item) => item.url === "/404/");
    if (!notFound || !notFound.head) throw new Error("Prerendering produced no 404 result.");
    const faPrefix = JSON.stringify(`${basePath}fa/`);
    const faNotFoundPath = JSON.stringify(`${basePath}fa/404/`);
    const localizedRedirect = `<script>(function(){var p=location.pathname;if(p.indexOf(${faPrefix})===0){location.replace(${faNotFoundPath});}})();</script>`;
    let notFoundHtml = templateWithHead(notFound.head, notFound.html);
    notFoundHtml = notFoundHtml.replace("</head>", () => `${localizedRedirect}\n</head>`);
    writeFileSync(join(outDir, "404.html"), notFoundHtml);

    // Persian missing URLs are detected by the static 404 shell and land on a
    // fully prerendered RTL 404 page, avoiding a hydration language mismatch.
    const faNotFound = results.find((item) => item.url === "/fa/404/");
    if (faNotFound?.head) {
      mkdirSync(join(outDir, "fa", "404"), { recursive: true });
      writeFileSync(
        join(outDir, "fa", "404", "index.html"),
        templateWithHead(faNotFound.head, faNotFound.html),
      );
    }
    return routes.length;
  } finally {
    rmSync(ssrOutDir, { recursive: true, force: true });
  }
};
