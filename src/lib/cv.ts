import { type Stats, statSync } from "node:fs";
import path from "node:path";

const BYTES_PER_KILOBYTE: number = 1024;
const BYTES_PER_MEGABYTE: number = BYTES_PER_KILOBYTE * BYTES_PER_KILOBYTE;
const BYTES_UNIT: string = "B";
const KILOBYTES_UNIT: string = "KB";
const MEGABYTES_UNIT: string = "MB";
const MEGABYTE_DECIMALS: number = 1;
const CV_PREFIX: string = "CV";
const PDF_EXTENSION: string = "pdf";
const DIACRITIC_MARKS: RegExp = /[\u0300-\u036f]/g;
const UNSAFE_FILE_NAME_CHARACTERS: RegExp = /[^A-Za-z0-9\s-]/g;
const WHITESPACE_RUN: RegExp = /\s+/g;
const UNSAFE_LANGUAGE_CHARACTERS: RegExp = /[^A-Z0-9]/g;
const SAFE_LOCALE: RegExp = /^[a-z]{2}$/;

export interface CvInformation {
  href: string;
  fileName: string;
  sizeLabel: string;
}

function slugifyName(name: string): string {
  return name
    .normalize("NFD")
    .replace(DIACRITIC_MARKS, "")
    .replace(UNSAFE_FILE_NAME_CHARACTERS, "")
    .trim()
    .split(WHITESPACE_RUN)
    .filter((part: string): boolean => part.length > 0)
    .join("-");
}

function normalizeLanguage(locale: string): string {
  return locale.trim().toUpperCase().replace(UNSAFE_LANGUAGE_CHARACTERS, "");
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    throw new RangeError(`Invalid file size: ${bytes}`);
  }
  if (bytes < BYTES_PER_KILOBYTE) {
    return `${bytes} ${BYTES_UNIT}`;
  }
  if (bytes < BYTES_PER_MEGABYTE) {
    return `${Math.round(bytes / BYTES_PER_KILOBYTE)} ${KILOBYTES_UNIT}`;
  }
  return `${(bytes / BYTES_PER_MEGABYTE).toFixed(MEGABYTE_DECIMALS)} ${MEGABYTES_UNIT}`;
}

export function cvFileName(name: string, locale: string): string {
  const baseName: string = [
    CV_PREFIX,
    slugifyName(name),
    normalizeLanguage(locale),
  ]
    .filter((part: string): boolean => part.length > 0)
    .join("-");
  return `${baseName}.${PDF_EXTENSION}`;
}

export function getCvInfo(
  cv: string,
  locale: string,
  ownerName: string,
): CvInformation | null {
  if (!SAFE_LOCALE.test(locale)) {
    return null;
  }
  try {
    const stats: Stats = statSync(path.join(cv, `cv-${locale}.pdf`));
    if (!stats.isFile() || stats.size === 0) {
      return null;
    }
    return {
      href: `/cv/cv-${locale}.pdf`,
      fileName: cvFileName(ownerName, locale),
      sizeLabel: formatFileSize(stats.size),
    };
  } catch {
    return null;
  }
}

export function findMissingCvFiles(
  cv: string,
  locales: readonly string[],
): string[] {
  return locales
    .filter((locale: string) => getCvInfo(cv, locale, "x") === null)
    .map((locale: string) => `public/cv/cv-${locale}.pdf`);
}
