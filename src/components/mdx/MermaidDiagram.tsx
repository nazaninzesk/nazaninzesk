import { LoaderCircle } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/app/ThemeProvider";

const sanitizeId = (value: string) => value.replace(/[^a-zA-Z0-9_-]/g, "");

export interface MermaidDiagramProps {
  chart: string;
  caption?: string;
}

export const MermaidDiagram = ({ chart, caption }: MermaidDiagramProps) => {
  const { t } = useTranslation();
  const { resolvedTheme } = useTheme();
  const reactId = useId();
  const diagramId = `mermaid-${sanitizeId(reactId)}-${resolvedTheme}`;
  const [state, setState] = useState<{ status: "loading" | "ready" | "error"; svg?: string }>({
    status: "loading",
  });

  useEffect(() => {
    let cancelled = false;
    const renderDiagram = async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        const styles = getComputedStyle(document.documentElement);
        const readVar = (name: string, fallback: string) =>
          styles.getPropertyValue(name).trim() || fallback;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: resolvedTheme === "dark" ? "dark" : "base",
          fontFamily: readVar("--font-sans", "Inter, sans-serif"),
          themeVariables: {
            primaryColor: readVar("--primary", "#167D55"),
            primaryTextColor: readVar("--primary-foreground", "#ffffff"),
            primaryBorderColor: readVar("--primary", "#167D55"),
            lineColor: readVar("--muted-foreground", "#52635A"),
            secondaryColor: readVar("--accent", "#D8EBDF"),
            tertiaryColor: readVar("--muted", "#E7EDE8"),
            background: readVar("--card", "#ffffff"),
            textColor: readVar("--foreground", "#101412"),
          },
        });
        const result = await mermaid.render(diagramId, chart.trim());
        if (!cancelled) setState({ status: "ready", svg: result.svg });
      } catch {
        if (!cancelled) setState({ status: "error" });
      }
    };
    void renderDiagram();
    return () => {
      cancelled = true;
    };
  }, [chart, diagramId, resolvedTheme]);

  const label = caption ?? t("mdx.diagram");

  return (
    <figure
      className="mdx-diagram"
      data-mermaid={state.status}
      aria-busy={state.status === "loading"}
    >
      {state.status === "ready" && state.svg ? (
        <div
          className="mermaid-frame"
          role="img"
          aria-label={label}
          dangerouslySetInnerHTML={{ __html: state.svg }}
        />
      ) : state.status === "error" ? (
        <div className="mermaid-frame mermaid-fallback" role="group" aria-label={label}>
          <p className="text-sm font-medium text-muted-foreground">{t("mdx.diagramError")}</p>
          <pre>
            <code>{chart}</code>
          </pre>
        </div>
      ) : (
        <div
          className="mermaid-frame flex min-h-36 items-center justify-center gap-2 text-sm text-muted-foreground"
          role="status"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          {t("mdx.diagramLoading")}
        </div>
      )}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
};
