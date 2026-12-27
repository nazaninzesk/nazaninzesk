import {
  ArrowUpRight,
  BookOpen,
  FileText,
  FolderKanban,
  NotebookPen,
  Search as SearchIcon,
  Sparkles,
} from "lucide-react";
import MiniSearch from "minisearch";
import { useEffect, useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AppLocale } from "@/lib/locales";
import { assetUrl } from "@/lib/url";

export type SearchGroup = "pages" | "projects" | "journal" | "skills" | "books";

export interface SearchDocument {
  id: string;
  title: string;
  description: string;
  keywords: string;
  group: SearchGroup;
  url: string;
  locale: AppLocale;
}

interface SearchIndexCache {
  index: MiniSearch<SearchDocument>;
  docs: SearchDocument[];
}

const searchCache = new Map<string, SearchIndexCache>();

const GROUP_ORDER: SearchGroup[] = ["pages", "projects", "journal", "skills", "books"];
const GROUP_LABELS: Record<SearchGroup, string> = {
  pages: "search.groupPages",
  projects: "search.groupProjects",
  journal: "search.groupJournal",
  skills: "search.groupSkills",
  books: "search.groupBooks",
};
const GROUP_ICONS = {
  pages: FileText,
  projects: FolderKanban,
  journal: NotebookPen,
  skills: Sparkles,
  books: BookOpen,
} as const;

const loadIndex = async (locale: AppLocale, cacheKey: string): Promise<SearchIndexCache> => {
  const cached = searchCache.get(cacheKey);
  if (cached) return cached;
  const response = await fetch(assetUrl(`/search-index.${locale}.json`), {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`Search index request failed: ${response.status}`);
  const docs = (await response.json()) as SearchDocument[];
  const index = new MiniSearch<SearchDocument>({
    idField: "id",
    fields: ["title", "description", "keywords"],
    storeFields: ["title", "description", "group", "url", "locale", "keywords"],
    searchOptions: {
      boost: { title: 2.2, keywords: 1.3 },
      prefix: true,
      fuzzy: 0.2,
      combineWith: "AND",
    },
  });
  index.addAll(docs);
  const result = { index, docs };
  searchCache.set(cacheKey, result);
  return result;
};

export interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [cache, setCache] = useState<SearchIndexCache | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const listId = useId();

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const cacheKey = `${locale}:${assetUrl(`/search-index.${locale}.json`)}`;
    let cancelled = false;
    setStatus((current) => (current === "ready" ? current : "loading"));
    loadIndex(locale, cacheKey)
      .then((result) => {
        if (cancelled) return;
        setCache(result);
        setStatus("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [open, locale]);

  const results = useMemo(() => {
    const trimmed = query.trim();
    if (!cache || !trimmed) return [];
    return cache.index.search(trimmed).slice(0, 16) as unknown as (SearchDocument & {
      score: number;
    })[];
  }, [cache, query]);

  const grouped = useMemo(() => {
    const groups = new Map<SearchGroup, (SearchDocument & { score: number })[]>();
    for (const result of results) {
      const list = groups.get(result.group) ?? [];
      list.push(result);
      groups.set(result.group, list);
    }
    return GROUP_ORDER.flatMap((group) => {
      const items = groups.get(group);
      return items && items.length > 0 ? [{ group, items }] : [];
    });
  }, [results]);

  const trimmedQuery = query.trim();
  const showEmptyHint = trimmedQuery.length === 0 && status === "ready";
  const showNoResults = trimmedQuery.length > 0 && status === "ready" && results.length === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-[12%] max-w-[calc(100%-1.5rem)] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl"
        data-search-dialog="true"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>{t("search.title")}</DialogTitle>
          <DialogDescription>{t("search.description")}</DialogDescription>
        </DialogHeader>
        <Command shouldFilter={false} loop className="bg-popover">
          <div className="flex items-center gap-2.5 border-b border-border px-4">
            <SearchIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <CommandInput
              value={query}
              onValueChange={setQuery}
              placeholder={t("search.placeholder")}
              aria-label={t("search.placeholder")}
              aria-controls={listId}
              className="h-13 text-[0.9375rem]"
            />
          </div>
          <CommandList id={listId} className="max-h-[min(60vh,25rem)] p-2">
            {status === "loading" && (
              <p role="status" className="px-3 py-8 text-center text-sm text-muted-foreground">
                {t("search.loading")}
              </p>
            )}
            {status === "error" && (
              <p
                role="alert"
                className="px-4 py-8 text-center text-sm leading-relaxed text-muted-foreground"
              >
                {t("search.error")}
              </p>
            )}
            {showEmptyHint && (
              <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                {t("search.empty")}
              </p>
            )}
            {showNoResults && (
              <p role="status" className="px-3 py-8 text-center text-sm text-muted-foreground">
                {t("search.noResults", { query: trimmedQuery })}
              </p>
            )}
            {status === "ready" &&
              grouped.map(({ group, items }) => {
                const GroupIcon = GROUP_ICONS[group];
                return (
                  <CommandGroup
                    key={group}
                    heading={t(GROUP_LABELS[group])}
                    className="mb-1 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-[0.6875rem] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:tracking-[0.12em] [&_[cmdk-group-heading]]:uppercase"
                  >
                    {items.map((item) => (
                      <CommandItem
                        key={item.id}
                        value={item.id}
                        onSelect={() => {
                          onOpenChange(false);
                          navigate(item.url);
                        }}
                        className="group flex cursor-pointer items-start gap-3 rounded-xl px-2.5 py-2.5 data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
                      >
                        <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-primary">
                          <GroupIcon className="size-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-foreground group-data-[selected=true]:text-accent-foreground">
                            {item.title}
                          </span>
                          <span className="mt-0.5 line-clamp-1 block text-xs text-muted-foreground group-data-[selected=true]:text-accent-foreground/80">
                            {item.description}
                          </span>
                        </span>
                        <ArrowUpRight
                          className="mt-1 size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-data-[selected=true]:opacity-100"
                          aria-hidden="true"
                        />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                );
              })}
          </CommandList>
          <div className="hidden items-center gap-4 border-t border-border bg-muted/35 px-4 py-2.5 text-[0.6875rem] text-muted-foreground sm:flex">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono">↑↓</kbd>
              {t("search.hintNavigate")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono">↵</kbd>
              {t("search.hintSelect")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono">
                esc
              </kbd>
              {t("search.hintClose")}
            </span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

export default SearchDialog;
