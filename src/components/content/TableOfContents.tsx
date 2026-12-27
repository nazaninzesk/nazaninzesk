import { useTranslation } from "react-i18next";
import type { Heading } from "@/content/types";

export const TableOfContents = ({ headings }: { headings: Heading[] }) => {
  const { t } = useTranslation();
  if (headings.length === 0) return null;
  return (
    <nav aria-label={t("journal.toc")} data-toc="true" className="text-sm">
      <p className="meta-label">{t("journal.toc")}</p>
      <ul className="mt-3 space-y-1 border-s border-border ps-3.5">
        {headings.map((heading) => (
          <li key={heading.id} className={heading.level === 3 ? "ps-3" : undefined}>
            <a
              href={`#${heading.id}`}
              className="block rounded-sm py-1 leading-snug text-muted-foreground transition-colors duration-150 hover:text-primary"
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
};
