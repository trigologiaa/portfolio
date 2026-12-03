import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { type Locale, routing } from "@/i18n/routing";

const ELLIPSIS: string = "…";
const MIN_WORD_CUT_RATIO: number = 0.5;
const OG_LOCALES: Record<Locale, string> = {
  en: "en_US",
  es: "es_AR",
};

export const MAX_TITLE_LENGTH: number = 60;
export const MAX_DESCRIPTION_LENGTH: number = 160;

interface PageMetadataInput {
  locale: string;
  path: string;
  title: string;
  description: string;
  siteUrl: string;
  siteName: string;
}

export interface Alternates {
  canonical: string;
  languages: Record<string, string>;
}

export function absoluteUrl(url: string, path: string): string {
  return `${url}${path}`;
}

export function buildAlternates(
  locale: string,
  path: string,
  url: string,
): Alternates {
  const languages: Record<string, string> = {};
  for (const code of routing.locales) {
    languages[code] = absoluteUrl(url, localizedPath(code, path));
  }
  languages["x-default"] = absoluteUrl(
    url,
    localizedPath(routing.defaultLocale, path),
  );
  return {
    canonical: absoluteUrl(url, localizedPath(locale, path)),
    languages,
  };
}

export function buildPageMetadata(input: PageMetadataInput): Metadata {
  const { locale, path, siteUrl, siteName } = input;
  const title: string = limitTitle(input.title);
  const description: string = truncate(
    input.description,
    MAX_DESCRIPTION_LENGTH,
  );
  const alternates: Alternates = buildAlternates(locale, path, siteUrl);
  const ogLocale: Locale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  return {
    title,
    description,
    alternates,
    openGraph: {
      type: "website",
      title,
      description,
      url: alternates.canonical,
      siteName,
      locale: OG_LOCALES[ogLocale],
      alternateLocale: routing.locales
        .filter((code) => code !== locale)
        .map((code) => OG_LOCALES[code]),
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export function getUrl(
  env: Record<string, string | undefined> = process.env,
): string {
  const value: string | undefined = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!value) {
    throw new Error(
      "Missing environment variable: NEXT_PUBLIC_SITE_URL (for example https://your-site.vercel.app)",
    );
  }
  try {
    new URL(value);
  } catch {
    throw new Error(`NEXT_PUBLIC_SITE_URL is not a valid address: "${value}"`);
  }
  return value.replace(/\/+$/, "");
}

export function limitTitle(title: string): string {
  return truncate(title, MAX_TITLE_LENGTH);
}

export function localizedPath(locale: string, path: string): string {
  const clean: string = path === "/" ? "" : path;
  return `/${locale}${clean}`;
}

export function truncate(text: string, max: number): string {
  const clean: string = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) {
    return clean;
  }
  const slice: string = clean.slice(0, max - ELLIPSIS.length);
  const lastSpace: number = slice.lastIndexOf(" ");
  const cut: string =
    lastSpace > max * MIN_WORD_CUT_RATIO ? slice.slice(0, lastSpace) : slice;
  return `${cut.trimEnd()}${ELLIPSIS}`;
}
