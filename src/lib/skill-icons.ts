import {
  Braces,
  ClipboardCheck,
  Code2,
  Component,
  Database,
  FlaskConical,
  GitBranch,
  Palette,
  Sparkles,
  Terminal,
  TestTube2,
  Workflow,
  Zap,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  code: Code2,
  braces: Braces,
  terminal: Terminal,
  component: Component,
  palette: Palette,
  zap: Zap,
  "test-tube": TestTube2,
  "flask-conical": FlaskConical,
  "clipboard-check": ClipboardCheck,
  "git-branch": GitBranch,
  workflow: Workflow,
  database: Database,
};

export const getSkillIcon = (name: string | null | undefined): LucideIcon =>
  (name && ICONS[name]) || Sparkles;
