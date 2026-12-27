import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import { App } from "./app/App";
import { HeadCollectorProvider, type HeadCollector } from "./components/seo/Seo";
import { getBasePath, getRouterBasename, withBase } from "./lib/url";

export interface ServerRenderResult {
  html: string;
  head: HeadCollector["current"];
}

/** Deterministic synchronous SSR used only at build time by scripts/prerender.ts. */
export const render = (url: string): ServerRenderResult => {
  const collector: HeadCollector = { current: null };
  const basename = getRouterBasename();
  const location = basename ? withBase(getBasePath(), url) : url;
  const html = renderToString(
    <StaticRouter basename={basename} location={location}>
      <HeadCollectorProvider collector={collector}>
        <App />
      </HeadCollectorProvider>
    </StaticRouter>,
  );
  return { html, head: collector.current };
};
