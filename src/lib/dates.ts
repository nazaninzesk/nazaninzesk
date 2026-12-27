import type { AppLocale } from "./url";
import { localeToIntl } from "./locales";

const DATE_VALUE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_VALUE = /^(\d{4})-(\d{2})$/;

const parseUtcDate = (value: string): Date | null => {
  const match = DATE_VALUE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
};

const parseUtcMonth = (value: string): Date | null => {
  const match = MONTH_VALUE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return new Date(Date.UTC(year, month - 1, 1));
};

export const formatDate = (
  value: string | null | undefined,
  locale: AppLocale,
  options: { month?: "short" | "long"; day?: boolean } = {},
): string | null => {
  if (!value) return null;
  const date = parseUtcDate(value);
  if (!date) return null;
  const formatter = new Intl.DateTimeFormat(localeToIntl(locale), {
    year: "numeric",
    month: options.month ?? "short",
    day: options.day === false ? undefined : "numeric",
    timeZone: "UTC",
  });
  return formatter.format(date);
};

export const formatYearMonth = (
  value: string | null | undefined,
  locale: AppLocale,
  options: { month?: "short" | "long" } = {},
): string | null => {
  if (!value) return null;
  const date = parseUtcMonth(value);
  if (!date) return null;
  const formatter = new Intl.DateTimeFormat(localeToIntl(locale), {
    year: "numeric",
    month: options.month ?? "short",
    timeZone: "UTC",
  });
  return formatter.format(date);
};

export const formatDateRange = (
  start: string | null | undefined,
  end: string | null | undefined,
  current: boolean,
  locale: AppLocale,
  presentLabel: string,
): string | null => {
  const startText = formatYearMonth(start, locale);
  if (!startText) return null;
  if (current || !end) return `${startText} – ${presentLabel}`;
  const endText = formatYearMonth(end, locale);
  return endText ? `${startText} – ${endText}` : startText;
};
