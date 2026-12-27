import {
  Briefcase,
  Compass,
  FileText,
  FolderKanban,
  GraduationCap,
  Home,
  Library,
  Mail,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { NavIconName } from "@/config/navigation";

export const NAV_ICONS: Record<NavIconName, LucideIcon> = {
  home: Home,
  user: UserRound,
  "folder-kanban": FolderKanban,
  briefcase: Briefcase,
  "notebook-pen": NotebookPen,
  mail: Mail,
  "file-text": FileText,
  "graduation-cap": GraduationCap,
  sparkles: Sparkles,
  library: Library,
  compass: Compass,
  shield: ShieldCheck,
};
