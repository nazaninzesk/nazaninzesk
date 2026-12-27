/// <reference types="vite/client" />

declare const __SITE_BASE__: string;
declare const __SITE_URL__: string;
declare const __FIXTURE_BUILD__: boolean;

declare module "*.mdx" {
  import type { ComponentType } from "react";
  const MDXComponent: ComponentType<Record<string, unknown>>;
  export default MDXComponent;
}

declare module "*.md" {
  import type { ComponentType } from "react";
  const MarkdownComponent: ComponentType<Record<string, unknown>>;
  export default MarkdownComponent;
}
