import { render, type RenderResult } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router";
import { App } from "@/app/App";
import type { PortfolioOverrides } from "@/app/PortfolioProvider";
import type { ContentComponent } from "@/generated/content-modules";
import { getTestContent, type ContentMode } from "./content";

export interface RenderAppOptions {
  path?: string;
  mode?: ContentMode;
  overrides?: PortfolioOverrides;
}

export const getAppOverrides = (
  mode: ContentMode,
  extra: PortfolioOverrides = {},
): PortfolioOverrides => {
  const content = getTestContent(mode);
  return {
    manifest: content.manifest,
    brand: content.brand,
    features: content.features,
    site: content.site,
    fixture: mode === "fixture",
    modules: {} as Record<string, ContentComponent>,
    ...extra,
  };
};

export const renderApp = ({
  path = "/",
  mode = "production",
  overrides = {},
}: RenderAppOptions = {}): RenderResult => {
  const merged = getAppOverrides(mode, overrides);
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App fixture={merged.fixture} overrides={merged} />
    </MemoryRouter>,
  );
};

export const renderElement = (ui: ReactElement, path = "/"): RenderResult =>
  render(<MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>);
