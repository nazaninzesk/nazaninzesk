import { createContext, useContext, useMemo, type ReactNode } from "react";
import brandAssetsJson from "@/generated/brand-assets.json";
import buildInfoJson from "@/generated/build-info.json";
import { contentModules, type ContentComponent } from "@/generated/content-modules";
import contentManifestJson from "@/generated/content-manifest.json";
import { resolveFeatures, type FeatureFlags } from "@/config/features";
import { isFixtureRuntime, resolveSiteConfig, type SiteConfig } from "@/config/site";
import type { BrandAssetsState, BuildInfo, ContentManifest } from "@/content/types";
import { getAllRoutes, type RouteDescriptor } from "@/lib/routing/route-manifest";

export interface PortfolioOverrides {
  manifest?: ContentManifest;
  features?: FeatureFlags;
  site?: SiteConfig;
  brand?: BrandAssetsState;
  modules?: Record<string, ContentComponent>;
  fixture?: boolean;
  generatedAt?: string;
}

export interface PortfolioContextValue {
  manifest: ContentManifest;
  features: FeatureFlags;
  site: SiteConfig;
  brand: BrandAssetsState;
  modules: Record<string, ContentComponent>;
  routes: RouteDescriptor[];
  fixture: boolean;
  generatedAt: string;
}

const productionManifest = contentManifestJson as unknown as ContentManifest;
const productionBrand = brandAssetsJson as unknown as BrandAssetsState;
const productionBuildInfo = buildInfoJson as unknown as BuildInfo;

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export interface PortfolioProviderProps {
  children: ReactNode;
  fixture?: boolean;
  overrides?: PortfolioOverrides;
}

export const PortfolioProvider = ({ children, fixture, overrides }: PortfolioProviderProps) => {
  const runtimeFixture = fixture ?? overrides?.fixture ?? isFixtureRuntime();
  const manifest = overrides?.manifest ?? productionManifest;
  const features = overrides?.features ?? resolveFeatures(runtimeFixture);
  const site = overrides?.site ?? resolveSiteConfig(runtimeFixture);
  const brand = overrides?.brand ?? productionBrand;
  const modules = overrides?.modules ?? contentModules;
  const generatedAt = overrides?.generatedAt ?? productionBuildInfo.generatedAt;
  const routes = useMemo(() => getAllRoutes(manifest, features), [manifest, features]);
  const value = useMemo<PortfolioContextValue>(
    () => ({
      manifest,
      features,
      site,
      brand,
      modules,
      routes,
      fixture: runtimeFixture,
      generatedAt,
    }),
    [manifest, features, site, brand, modules, routes, runtimeFixture, generatedAt],
  );
  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
};

export const usePortfolio = (): PortfolioContextValue => {
  const context = useContext(PortfolioContext);
  if (!context) throw new Error("usePortfolio must be used inside PortfolioProvider");
  return context;
};
