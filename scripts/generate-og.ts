import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import matter from "gray-matter";
import { OG_SECTIONS, getOgImagePathForSection, type OgSection } from "../src/config/og-images";
import { baseSiteConfig } from "../src/config/site";
import type { AppLocale } from "../src/lib/locales";
import { getRuntimePaths } from "./lib/paths";

const toDataUrl = (buffer: Buffer): string => `data:font/woff2;base64,${buffer.toString("base64")}`;

interface TranslationFile {
  nav: Record<string, string>;
  home: Record<string, string>;
  about: Record<string, string>;
  projects: Record<string, string>;
  career: Record<string, string>;
  experience: Record<string, string>;
  education: Record<string, string>;
  skills: Record<string, string>;
  resume: Record<string, string>;
  contact: Record<string, string>;
  journal: Record<string, string>;
  bookshelf: Record<string, string>;
  beyondCode: Record<string, string>;
}

interface OgCard {
  section: OgSection;
  locale: AppLocale;
  eyebrow: string;
  title: string;
  description: string;
  footerRole: string;
}

const readFrontmatter = (rootDir: string, relativePath: string): Record<string, unknown> => {
  try {
    return matter(readFileSync(join(rootDir, relativePath), "utf8")).data;
  } catch {
    return {};
  }
};

const stringField = (data: Record<string, unknown>, key: string, fallback: string): string => {
  const value = data[key];
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
};

const copy = (value: string | undefined, fallback: string): string =>
  value && value.trim() ? value.trim() : fallback;

const buildCards = (
  rootDir: string,
  locales: Record<AppLocale, TranslationFile>,
  site: typeof baseSiteConfig,
): OgCard[] => {
  const cards: OgCard[] = [];
  for (const locale of ["en", "fa"] as const) {
    const t = locales[locale];
    const profile = readFrontmatter(rootDir, `content/profile/${locale}.md`);
    const about = readFrontmatter(rootDir, `content/pages/about/${locale}.mdx`);
    const privacy = readFrontmatter(rootDir, `content/pages/privacy/${locale}.mdx`);
    const siteName = site.localizedNames[locale];
    const role = stringField(
      profile,
      "title",
      locale === "fa" ? "مهندس نرم‌افزار" : "Software Engineer",
    );
    const homeSeoTitle = copy(t.home.seoTitle, siteName);
    const homeTagline = homeSeoTitle.split(" — ").slice(1).join(" — ") || homeSeoTitle;
    const entries: Record<OgSection, { eyebrow: string; title: string; description: string }> = {
      home: {
        eyebrow: homeTagline,
        title: siteName,
        description: stringField(profile, "summary", copy(t.home.seoDescription, "")),
      },
      about: {
        eyebrow: t.nav.about ?? (locale === "fa" ? "درباره من" : "About"),
        title: stringField(about, "title", copy(t.about.seoTitle, "About")),
        description: stringField(about, "description", copy(t.about.seoDescription, "")),
      },
      projects: {
        eyebrow: copy(t.nav.projects, "Projects"),
        title: copy(t.projects.title, "Projects"),
        description: copy(t.projects.seoDescription, ""),
      },
      career: {
        eyebrow: copy(t.nav.career, "Career"),
        title: copy(t.career.title, "Career overview"),
        description: copy(t.career.seoDescription, ""),
      },
      experience: {
        eyebrow: copy(t.nav.experience, "Experience"),
        title: copy(t.experience.title, "Experience"),
        description: copy(t.experience.seoDescription, ""),
      },
      education: {
        eyebrow: copy(t.nav.education, "Education"),
        title: copy(t.education.title, "Education"),
        description: copy(t.education.seoDescription, ""),
      },
      skills: {
        eyebrow: copy(t.nav.skills, "Technical skills"),
        title: copy(t.skills.title, "Technical skills"),
        description: copy(t.skills.seoDescription, ""),
      },
      resume: {
        eyebrow: copy(t.nav.resume, "Resume"),
        title: copy(t.resume.seoTitle, "Résumé"),
        description: copy(t.resume.seoDescription, ""),
      },
      contact: {
        eyebrow: copy(t.nav.contact, "Contact"),
        title: copy(t.contact.seoTitle, "Contact"),
        description: copy(t.contact.seoDescription, ""),
      },
      privacy: {
        eyebrow: locale === "fa" ? "حریم خصوصی" : "Privacy",
        title: stringField(
          privacy,
          "title",
          locale === "fa" ? "سیاست حفظ حریم خصوصی" : "Privacy policy",
        ),
        description: stringField(
          privacy,
          "description",
          locale === "fa"
            ? "نحوه برخورد این نمونه‌کار ایستا با اطلاعات و حافظه محلی."
            : "How this static portfolio handles information and local storage.",
        ),
      },
      journal: {
        eyebrow: copy(t.nav.journal, "Journal"),
        title: copy(t.journal.title, "Journal"),
        description: copy(t.journal.seoDescription, ""),
      },
      bookshelf: {
        eyebrow: copy(t.nav.bookshelf, "Bookshelf"),
        title: copy(t.bookshelf.title, "Bookshelf"),
        description: copy(t.bookshelf.seoDescription, ""),
      },
      "beyond-code": {
        eyebrow: copy(t.nav.beyondCode, "Beyond Code"),
        title: copy(t.beyondCode.title, "Beyond code"),
        description: copy(t.beyondCode.seoDescription, ""),
      },
    };
    for (const section of OG_SECTIONS) {
      cards.push({ section, locale, footerRole: role, ...entries[section] });
    }
  }
  return cards;
};

const renderCardHtml = (
  card: OgCard,
  fonts: { lora: string; manrope: string; inter: string; vazir: string },
  siteName: string,
  footerRole: string,
): string => {
  const rtl = card.locale === "fa";
  const titleFont = rtl ? "Vazirmatn" : "Lora";
  const sansFont = rtl ? "Vazirmatn" : "Manrope";
  const bodyFont = rtl ? "Vazirmatn" : "Inter";
  const titleLength = card.title.length;
  const titleSize = rtl
    ? titleLength > 19
      ? 68
      : titleLength > 12
        ? 80
        : 94
    : titleLength > 20
      ? 72
      : titleLength > 12
        ? 84
        : 98;

  return `<!doctype html>
<html lang="${card.locale}" dir="${rtl ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8" />
<style>
  @font-face { font-family: Lora; src: url("${fonts.lora}") format("woff2-variations"); font-weight: 400 700; font-style: normal; }
  @font-face { font-family: Manrope; src: url("${fonts.manrope}") format("woff2-variations"); font-weight: 200 800; font-style: normal; }
  @font-face { font-family: Inter; src: url("${fonts.inter}") format("woff2-variations"); font-weight: 100 900; font-style: normal; }
  @font-face { font-family: Vazirmatn; src: url("${fonts.vazir}") format("woff2-variations"); font-weight: 100 900; font-style: normal; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 1200px; height: 630px; overflow: hidden; background: #0b2a20; }
  .card {
    position: relative; width: 1200px; height: 630px; overflow: hidden; padding: 62px 72px 54px;
    color: #f1f5f2; font-family: ${bodyFont}, sans-serif;
    background:
      radial-gradient(circle at 88% 12%, rgba(82,183,136,.24), transparent 42%),
      linear-gradient(135deg, #0b2a20 0%, #0e3b2b 48%, #16523b 100%);
    display: flex; flex-direction: column; justify-content: space-between;
  }
  .art { position: absolute; inset-inline-end: -220px; top: -230px; width: 700px; height: 700px; opacity: .95; }
  .art .a1 { position: absolute; inset: 0; border-radius: 999px; background: rgba(82,183,136,.16); }
  .art .a2 { position: absolute; top: 110px; left: 110px; width: 480px; height: 480px; border-radius: 999px; border: 1px solid rgba(148,211,176,.38); }
  .art .a3 { position: absolute; top: 190px; left: 190px; width: 320px; height: 320px; border-radius: 999px; background: rgba(148,211,176,.09); }
  .leaf { position: absolute; inset-inline-end: 66px; top: 54px; width: 310px; height: 310px; opacity: .92; }
  .glow { position: absolute; inset-inline-start: -180px; bottom: -260px; width: 520px; height: 520px; border-radius: 999px; background: rgba(148,211,176,.08); border: 1px solid rgba(148,211,176,.18); }
  .content { position: relative; z-index: 2; display: flex; flex-direction: column; height: 100%; justify-content: space-between; }
  .eyebrow {
    display: inline-flex; align-items: center; gap: 12px; font-family: ${sansFont}, sans-serif;
    font-size: 17px; font-weight: 700; letter-spacing: .2em; text-transform: uppercase; color: #94d3b0;
  }
  [dir="rtl"] .eyebrow { letter-spacing: 0; font-size: 20px; }
  .eyebrow:before { content: ""; width: 34px; height: 1.5px; background: #94d3b0; flex: none; }
  .title {
    margin-top: 26px; max-width: 790px; font-family: ${titleFont}, Georgia, serif; font-size: ${titleSize}px;
    line-height: 1.06; font-weight: 600; letter-spacing: -0.025em; color: #f8fbf8;
  }
  [dir="rtl"] .title { letter-spacing: -0.01em; line-height: 1.22; max-width: 780px; }
  .description {
    margin-top: 24px; max-width: 700px; font-size: 23px; line-height: 1.62; color: #c6dbce;
    display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden;
  }
  [dir="rtl"] .description { font-size: 24px; line-height: 1.78; max-width: 690px; }
  .footer {
    display: flex; align-items: center; justify-content: space-between; gap: 24px;
    padding-top: 22px; border-top: 1px solid rgba(241,245,242,.17);
    font-family: ${sansFont}, sans-serif; font-size: 17px; letter-spacing: .02em; color: #b7d0c0;
  }
  [dir="rtl"] .footer { letter-spacing: 0; font-size: 19px; }
  .brand { display: inline-flex; align-items: center; gap: 12px; font-weight: 700; color: #eef5f0; }
  .dot { width: 9px; height: 9px; border-radius: 999px; background: #94d3b0; flex: none; }
  .role { text-align: end; }
  [dir="ltr"] .eyebrow { direction: ltr; }
</style>
</head>
<body>
  <div class="card">
    <div class="art" aria-hidden="true"><div class="a1"></div><div class="a2"></div><div class="a3"></div></div>
    <div class="glow" aria-hidden="true"></div>
    <svg class="leaf" viewBox="0 0 320 320" fill="none" aria-hidden="true">
      <path d="M46 276C120 216 190 154 274 76" stroke="#94d3b0" stroke-width="4" stroke-linecap="round" opacity=".7"/>
      <g fill="#52b788" opacity=".94">
        <ellipse cx="108" cy="216" rx="56" ry="21" transform="rotate(-40 108 216)"/>
        <ellipse cx="164" cy="160" rx="54" ry="20" transform="rotate(-45 164 160)"/>
        <ellipse cx="218" cy="106" rx="49" ry="19" transform="rotate(-50 218 106)"/>
        <ellipse cx="160" cy="218" rx="54" ry="20" transform="rotate(18 160 218)" fill="#3d9a71"/>
        <ellipse cx="212" cy="164" rx="49" ry="19" transform="rotate(12 212 164)" fill="#3d9a71"/>
        <ellipse cx="266" cy="110" rx="44" ry="18" transform="rotate(7 266 110)" fill="#94d3b0"/>
      </g>
    </svg>
    <div class="content">
      <div>
        <p class="eyebrow">${card.eyebrow}</p>
        <h1 class="title">${card.title}</h1>
        <p class="description">${card.description}</p>
      </div>
      <div class="footer">
        <span class="brand"><span class="dot"></span>${siteName}</span>
        <span class="role">${footerRole}</span>
      </div>
    </div>
  </div>
</body>
</html>`;
};

const main = async (): Promise<void> => {
  const paths = getRuntimePaths();
  const rootDir = paths.rootDir;
  const fontsDir = join(paths.publicSourceDir, "fonts");
  const fonts = {
    lora: toDataUrl(readFileSync(join(fontsDir, "lora-latin-wght-normal.woff2"))),
    manrope: toDataUrl(readFileSync(join(fontsDir, "manrope-latin-wght-normal.woff2"))),
    inter: toDataUrl(readFileSync(join(fontsDir, "inter-latin-wght-normal.woff2"))),
    vazir: toDataUrl(readFileSync(join(fontsDir, "vazirmatn-arabic-wght-normal.woff2"))),
  };
  const locales = {
    en: JSON.parse(readFileSync(join(rootDir, "src/locales/en/translation.json"), "utf8")),
    fa: JSON.parse(readFileSync(join(rootDir, "src/locales/fa/translation.json"), "utf8")),
  } as Record<AppLocale, TranslationFile>;
  const site = baseSiteConfig;
  const cards = buildCards(rootDir, locales, site);
  const profileByLocale: Record<AppLocale, Record<string, unknown>> = {
    en: readFrontmatter(rootDir, "content/profile/en.md"),
    fa: readFrontmatter(rootDir, "content/profile/fa.md"),
  };

  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?.trim();
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 1,
    });
    const outputRoot = join(paths.publicSourceDir, "images");
    const ogDir = join(outputRoot, "og");
    mkdirSync(ogDir, { recursive: true });
    for (const card of cards) {
      const siteName = site.localizedNames[card.locale];
      const footerRole = stringField(
        profileByLocale[card.locale],
        "title",
        card.locale === "fa" ? "مهندس نرم‌افزار" : "Software Engineer",
      );
      await page.setContent(renderCardHtml(card, fonts, siteName, footerRole), {
        waitUntil: "load",
      });
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
      const filename = getOgImagePathForSection(card.section, card.locale).split("/").pop();
      await page.screenshot({
        path: join(ogDir, filename ?? `${card.section}-${card.locale}.jpg`),
        type: "jpeg",
        quality: 88,
      });
      if (card.section === "home" && card.locale === "en") {
        await page.screenshot({
          path: join(outputRoot, "og-default.png"),
          type: "png",
        });
      }
    }
    console.log(
      `[og] Wrote ${cards.length} localized Open Graph cards to public/images/og/ and public/images/og-default.png (1200×630).`,
    );
  } finally {
    await browser.close();
  }
};

main().catch((error: unknown) => {
  console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
  process.exitCode = 1;
});
