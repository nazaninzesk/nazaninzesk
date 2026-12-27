import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

export interface CodeBlockProps {
  language?: string | null;
  code?: string;
  children?: ReactNode;
  className?: string;
}

export const CodeBlock = ({ language, code, children, className }: CodeBlockProps) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const handleCopy = async () => {
    const pre = frameRef.current?.querySelector("pre");
    const text = code ?? pre?.innerText ?? "";
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const label = copied ? t("mdx.copied") : t("mdx.copyCode");

  return (
    <div ref={frameRef} className={cn("code-frame", className)} data-code-block="true">
      <div className="code-frame-bar">
        <span>{language || t("mdx.code")}</span>
        <button type="button" onClick={handleCopy} className="code-copy-button" aria-label={label}>
          {copied ? (
            <Check className="size-3.5 text-primary" aria-hidden="true" />
          ) : (
            <Copy className="size-3.5" aria-hidden="true" />
          )}
          <span>{label}</span>
        </button>
      </div>
      {code !== undefined ? (
        <pre>
          <code>{code}</code>
        </pre>
      ) : (
        children
      )}
    </div>
  );
};
