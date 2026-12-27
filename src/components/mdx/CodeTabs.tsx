import { useTranslation } from "react-i18next";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CodeBlock } from "./CodeBlock";

export interface CodeTab {
  label: string;
  language: string;
  code: string;
}

export const CodeTabs = ({ tabs }: { tabs?: CodeTab[] }) => {
  const { t } = useTranslation();
  const validTabs = Array.isArray(tabs)
    ? tabs.filter((tab) => tab && typeof tab.code === "string")
    : [];
  if (validTabs.length === 0) return null;

  return (
    <Tabs
      defaultValue="tab-0"
      className="my-6 gap-0 overflow-hidden rounded-[calc(var(--radius)+2px)] border border-code-border bg-code-bg"
      data-code-tabs="true"
    >
      <TabsList
        aria-label={t("mdx.codeTabs")}
        className="h-auto w-full justify-start gap-1 rounded-none border-b border-code-border bg-code-toolbar p-1.5"
      >
        {validTabs.map((tab, index) => (
          <TabsTrigger
            key={`${tab.label}-${index}`}
            value={`tab-${index}`}
            className="h-8 flex-none rounded-lg border-0 px-3 text-xs font-semibold text-code-muted shadow-none data-[state=active]:bg-code-bg data-[state=active]:text-code-foreground dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-code-bg dark:data-[state=active]:text-code-foreground"
          >
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {validTabs.map((tab, index) => (
        <TabsContent key={`${tab.label}-${index}`} value={`tab-${index}`} className="mt-0">
          <CodeBlock
            language={tab.language}
            code={tab.code}
            className="my-0 rounded-none border-0 shadow-none"
          />
        </TabsContent>
      ))}
    </Tabs>
  );
};
