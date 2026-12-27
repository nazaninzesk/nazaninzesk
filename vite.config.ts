import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import mdx, { type Options as MdxOptions } from "@mdx-js/rollup";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypePrettyCode from "rehype-pretty-code";
import { normalizeBasePath, normalizeSiteUrl } from "./src/lib/url.ts";

const mdxOptions: MdxOptions = {
  include: /\.mdx?$/,
  remarkPlugins: [remarkFrontmatter, remarkGfm],
  rehypePlugins: [
    rehypeSlug,
    [
      rehypeAutolinkHeadings,
      {
        behavior: "append" as const,
        properties: {
          className: ["heading-anchor"],
          "aria-hidden": "true",
          tabIndex: -1,
          "data-heading-anchor": "true",
        },
        content: () => ({ type: "text" as const, value: "#" }),
      },
    ],
    [
      rehypePrettyCode,
      {
        theme: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" },
        keepBackground: false,
      },
    ],
  ],
};

export default defineConfig(() => {
  const isFixture = process.env.PORTFOLIO_FIXTURE === "1";
  const basePath = normalizeBasePath(process.env.BASE_PATH ?? "/");
  const siteUrl = normalizeSiteUrl(process.env.SITE_URL ?? "https://example.com");
  const outDir = process.env.OUT_DIR ?? (isFixture ? "dist-fixture" : "dist");
  const includeMermaid = process.env.INCLUDE_MERMAID !== "0";

  return {
    base: basePath,
    publicDir: ".site-public",
    plugins: [mdx(mdxOptions), react(), tailwindcss()],
    define: {
      __SITE_BASE__: JSON.stringify(basePath),
      __SITE_URL__: JSON.stringify(siteUrl),
      __FIXTURE_BUILD__: JSON.stringify(isFixture),
    },
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
        ...(includeMermaid
          ? {}
          : { mermaid: fileURLToPath(new URL("./src/lib/mermaid-disabled.ts", import.meta.url)) }),
      },
    },
    build: {
      outDir,
      emptyOutDir: true,
      target: "es2022",
      sourcemap: false,
    },
    server: {
      host: "127.0.0.1",
      port: 3031,
      strictPort: true,
    },
    preview: {
      host: "127.0.0.1",
      port: 4174,
      strictPort: true,
    },
  };
});
