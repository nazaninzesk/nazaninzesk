import type { TFunction } from "i18next";
import type { BookEntry } from "@/content/types";
import { humanizeSlug } from "./i18n";

type Translate = TFunction;

export const getCategoryLabel = (t: Translate, slug: string): string =>
  t(`taxonomies.categories.${slug}`, { defaultValue: humanizeSlug(slug) });

export const getTagLabel = (t: Translate, slug: string): string =>
  t(`taxonomies.tags.${slug}`, { defaultValue: humanizeSlug(slug) });

export const getProjectStatusLabel = (t: Translate, status: string): string =>
  t(`projectStatus.${status}`, { defaultValue: humanizeSlug(status) });

export const getProjectTypeLabel = (t: Translate, type: string): string =>
  t(`projectTypes.${type}`, { defaultValue: humanizeSlug(type) });

export const getEmploymentTypeLabel = (t: Translate, type: string): string =>
  t(`employmentTypes.${type}`, { defaultValue: humanizeSlug(type) });

export const getWorkArrangementLabel = (t: Translate, arrangement: string): string =>
  t(`workArrangements.${arrangement}`, { defaultValue: humanizeSlug(arrangement) });

export const getSkillLevelLabel = (t: Translate, level: string): string =>
  t(`skillLevels.${level}`, { defaultValue: humanizeSlug(level) });

export const getBookStatusLabel = (t: Translate, status: BookEntry["status"]): string =>
  t(`bookshelf.status.${status}`);

export const getAvailabilityLabel = (t: Translate, status: string): string =>
  t(`availability.${status}`, { defaultValue: humanizeSlug(status) });

export const getReadingTimeLabel = (t: Translate, minutes: number): string =>
  t("journal.readTime", { minutes });
