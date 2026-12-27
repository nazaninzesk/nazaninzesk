import { z } from "zod";
import { LOCALES } from "../lib/locales";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const YEAR_MONTH_PATTERN = /^\d{4}-\d{2}$/;

export const isValidCalendarDate = (value: string): boolean => {
  if (!DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

export const isValidYearMonth = (value: string): boolean => {
  if (!YEAR_MONTH_PATTERN.test(value)) return false;
  const month = Number(value.slice(5, 7));
  return month >= 1 && month <= 12;
};

export const localeSchema = z.enum(LOCALES);
export const slugSchema = z
  .string()
  .min(1, "Slug cannot be empty")
  .max(80, "Slug must be 80 characters or fewer")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and single hyphens");

const dateSchema = z
  .string()
  .regex(DATE_PATTERN, "Use YYYY-MM-DD")
  .refine(isValidCalendarDate, "Use a real calendar date");

const yearMonthSchema = z
  .string()
  .regex(YEAR_MONTH_PATTERN, "Use YYYY-MM")
  .refine(isValidYearMonth, "Month must be between 01 and 12");

const httpUrlSchema = z
  .string()
  .url("Enter a valid URL")
  .refine((value) => /^https?:\/\//i.test(value), "URL must start with http:// or https://");

export const localizedTextSchema = z.object({
  en: z.string().trim().min(1, "English text is required"),
  fa: z.string().trim().min(1, "Persian text is required"),
});

export const seoSchema = z.object({
  title: z.string().trim().min(1).nullable().optional(),
  description: z.string().trim().min(1).nullable().optional(),
  noindex: z.boolean().default(false),
});

const baseContentFields = {
  locale: localeSchema,
  translationKey: slugSchema,
};

export const profileSchema = z.object({
  locale: localeSchema,
  title: z.string().trim().min(2, "Professional title is required"),
  eyebrow: z.string().trim().min(2, "Eyebrow is required"),
  headline: z.string().trim().min(2).nullable().default(null),
  summary: z.string().trim().min(20, "Write at least one clear sentence"),
  intro: z.string().trim().min(20).nullable().default(null),
  tagline: z.string().trim().min(2).nullable().default(null),
  availability: z.enum(["available", "open", "not-available"]).nullable().default(null),
  location: z.string().trim().min(2).nullable().default(null),
  languages: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        level: z.string().trim().min(1).nullable().default(null),
      }),
    )
    .default([]),
  updatedAt: dateSchema.nullable().default(null),
  seo: seoSchema.optional(),
});

export const pageSchema = z.object({
  ...baseContentFields,
  title: z.string().trim().min(2),
  description: z.string().trim().min(20),
  slug: slugSchema.nullable().optional(),
  eyebrow: z.string().trim().min(2).nullable().default(null),
  updatedAt: dateSchema.nullable().default(null),
  draft: z.boolean().default(false),
  seo: seoSchema.optional(),
});

export const projectSchema = z
  .object({
    ...baseContentFields,
    title: z.string().trim().min(2),
    slug: slugSchema.nullable().optional(),
    description: z.string().trim().min(20),
    category: slugSchema,
    status: z.enum(["planned", "in-progress", "completed", "maintained", "archived"]),
    projectType: z
      .enum([
        "personal",
        "academic",
        "professional",
        "open-source",
        "learning",
        "freelance",
        "internship",
      ])
      .nullable()
      .default(null),
    startedAt: dateSchema.nullable().default(null),
    completedAt: dateSchema.nullable().default(null),
    featured: z.boolean().default(false),
    featuredOrder: z.number().int().min(1).nullable().default(null),
    draft: z.boolean().default(true),
    cover: z.string().trim().min(1).nullable().default(null),
    technologies: z.array(z.string().trim().min(1)).default([]),
    repository: httpUrlSchema.nullable().default(null),
    demo: httpUrlSchema.nullable().default(null),
    githubRepo: z.string().trim().min(1).nullable().default(null),
    seo: seoSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.startedAt && value.completedAt && value.completedAt < value.startedAt) {
      ctx.addIssue({
        code: "custom",
        path: ["completedAt"],
        message: "completedAt cannot be earlier than startedAt",
      });
    }
  });

export const experienceSchema = z
  .object({
    ...baseContentFields,
    position: z.string().trim().min(2),
    organization: z.string().trim().min(1),
    employmentType: z.enum([
      "full-time",
      "part-time",
      "internship",
      "freelance",
      "volunteer",
      "research",
      "academic",
      "apprenticeship",
      "self-employed",
    ]),
    startDate: yearMonthSchema,
    endDate: yearMonthSchema.nullable().default(null),
    current: z.boolean().default(false),
    location: z.string().trim().min(1).nullable().default(null),
    workArrangement: z.enum(["on-site", "hybrid", "remote"]).nullable().default(null),
    description: z.string().trim().min(20),
    responsibilities: z.array(z.string().trim().min(1)).default([]),
    achievements: z.array(z.string().trim().min(1)).default([]),
    technologies: z.array(z.string().trim().min(1)).default([]),
    relatedProjects: z.array(slugSchema).default([]),
    draft: z.boolean().default(true),
    seo: seoSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.current && value.endDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Leave endDate empty when current is true",
      });
    }
    if (value.endDate && value.endDate < value.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "endDate cannot be earlier than startDate",
      });
    }
  });

export const educationSchema = z
  .object({
    ...baseContentFields,
    institution: z.string().trim().min(2),
    degree: z.string().trim().min(2),
    fieldOfStudy: z.string().trim().min(2),
    startDate: yearMonthSchema,
    endDate: yearMonthSchema.nullable().default(null),
    current: z.boolean().default(false),
    location: z.string().trim().min(1).nullable().default(null),
    description: z.string().trim().min(10).nullable().default(null),
    coursework: z.array(z.string().trim().min(1)).default([]),
    projects: z.array(slugSchema).default([]),
    certificateUrl: httpUrlSchema.nullable().default(null),
    certificateImage: z.string().trim().min(1).nullable().default(null),
    draft: z.boolean().default(true),
    seo: seoSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.current && value.endDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Leave endDate empty when current is true",
      });
    }
    if (value.endDate && value.endDate < value.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "endDate cannot be earlier than startDate",
      });
    }
  });

export const certificationSchema = z
  .object({
    ...baseContentFields,
    name: z.string().trim().min(2),
    issuer: z.string().trim().min(2),
    issuedAt: dateSchema,
    expiresAt: dateSchema.nullable().default(null),
    credentialUrl: httpUrlSchema.nullable().default(null),
    description: z.string().trim().min(10).nullable().default(null),
    draft: z.boolean().default(true),
    seo: seoSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.expiresAt && value.expiresAt < value.issuedAt) {
      ctx.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "expiresAt cannot be earlier than issuedAt",
      });
    }
  });

export const journalSchema = z.object({
  ...baseContentFields,
  title: z.string().trim().min(2),
  slug: slugSchema.nullable().optional(),
  description: z.string().trim().min(20),
  excerpt: z.string().trim().min(10).nullable().default(null),
  publishedAt: dateSchema,
  updatedAt: dateSchema.nullable().default(null),
  category: slugSchema,
  tags: z.array(slugSchema).default([]),
  draft: z.boolean().default(true),
  featured: z.boolean().default(false),
  cover: z.string().trim().min(1).nullable().default(null),
  seo: seoSchema.optional(),
});

export const bookSchema = z
  .object({
    ...baseContentFields,
    title: z.string().trim().min(1),
    slug: slugSchema.nullable().optional(),
    originalTitle: z.string().trim().min(1).nullable().default(null),
    author: z.string().trim().min(1),
    language: z.string().trim().min(1).nullable().default(null),
    genre: z.array(z.string().trim().min(1)).default([]),
    cover: z.string().trim().min(1).nullable().default(null),
    status: z.enum(["reading", "completed", "want-to-read", "paused"]),
    startedAt: dateSchema.nullable().default(null),
    completedAt: dateSchema.nullable().default(null),
    rating: z.number().min(1).max(5).nullable().default(null),
    description: z.string().trim().min(20),
    favorite: z.boolean().default(false),
    relatedArticles: z.array(slugSchema).default([]),
    draft: z.boolean().default(true),
    seo: seoSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.startedAt && value.completedAt && value.completedAt < value.startedAt) {
      ctx.addIssue({
        code: "custom",
        path: ["completedAt"],
        message: "completedAt cannot be earlier than startedAt",
      });
    }
  });

export const skillLevelSchema = z.enum(["familiar", "learning", "practiced", "proficient"]);

export const skillCatalogSchema = z.object({
  version: z.literal(1).default(1),
  coreSkills: z.array(z.string().trim().min(1)).default([]),
  categories: z
    .array(
      z.object({
        id: slugSchema,
        title: localizedTextSchema,
        description: localizedTextSchema.nullable().optional(),
        skills: z
          .array(
            z.object({
              name: z.string().trim().min(1),
              description: localizedTextSchema.nullable().optional(),
              level: skillLevelSchema.nullable().optional(),
              relatedProjects: z.array(slugSchema).default([]),
              icon: z.string().trim().min(1).nullable().optional(),
            }),
          )
          .default([]),
      }),
    )
    .default([]),
});

export type ProfileData = z.infer<typeof profileSchema>;
export type PageData = z.infer<typeof pageSchema>;
export type ProjectData = z.infer<typeof projectSchema>;
export type ExperienceData = z.infer<typeof experienceSchema>;
export type EducationData = z.infer<typeof educationSchema>;
export type CertificationData = z.infer<typeof certificationSchema>;
export type JournalData = z.infer<typeof journalSchema>;
export type BookData = z.infer<typeof bookSchema>;
export type SkillCatalogData = z.infer<typeof skillCatalogSchema>;
export type SeoSchemaData = z.infer<typeof seoSchema>;
export type LocalizedText = z.infer<typeof localizedTextSchema>;
