import { describe, expect, it } from "vitest";
import { cvFileName, formatFileSize } from "@/lib/cv";

const BYTES_PER_KILOBYTE: number = 1024;
const BYTES_PER_MEGABYTE: number = BYTES_PER_KILOBYTE * BYTES_PER_KILOBYTE;
const SMALL_FILE_BYTES: number = 512;
const CV_KILOBYTES: number = 120;
const ONE_AND_A_HALF_KILOBYTES: number =
  BYTES_PER_KILOBYTE + BYTES_PER_KILOBYTE / 2;
const ONE_AND_A_HALF_MEGABYTES: number =
  BYTES_PER_MEGABYTE + BYTES_PER_MEGABYTE / 2;

describe("formatFileSize", (): void => {
  it("shows files under one kilobyte in bytes", (): void => {
    expect(formatFileSize(SMALL_FILE_BYTES)).toBe("512 B");
    expect(formatFileSize(1)).toBe("1 B");
  });

  it("shows kilobytes rounded to whole numbers", (): void => {
    expect(formatFileSize(CV_KILOBYTES * BYTES_PER_KILOBYTE)).toBe("120 KB");
    expect(formatFileSize(ONE_AND_A_HALF_KILOBYTES)).toBe("2 KB");
  });

  it("shows megabytes with one decimal", (): void => {
    expect(formatFileSize(ONE_AND_A_HALF_MEGABYTES)).toBe("1.5 MB");
  });

  it("keeps an empty file at zero bytes", (): void => {
    expect(formatFileSize(0)).toBe("0 B");
  });

  it("rejects sizes that cannot exist", (): void => {
    expect((): string => formatFileSize(-1)).toThrow(RangeError);
    expect((): string => formatFileSize(Number.NaN)).toThrow(RangeError);
    expect((): string => formatFileSize(Number.POSITIVE_INFINITY)).toThrow(
      RangeError,
    );
  });
});

describe("cvFileName", (): void => {
  it("joins the name with hyphens and adds the language", (): void => {
    expect(cvFileName("Ada Lovelace", "en")).toBe("CV-Ada-Lovelace-EN.pdf");
    expect(cvFileName("Ada Lovelace", "es")).toBe("CV-Ada-Lovelace-ES.pdf");
  });

  it("removes accents and characters that are not safe in a file name", (): void => {
    expect(cvFileName("José María Núñez", "es")).toBe(
      "CV-Jose-Maria-Nunez-ES.pdf",
    );
    expect(cvFileName("Ana /../ O'Brien", "en")).toBe("CV-Ana-OBrien-EN.pdf");
  });

  it("drops anything unsafe from the language suffix", (): void => {
    expect(cvFileName("Ada Lovelace", "../en")).toBe("CV-Ada-Lovelace-EN.pdf");
  });

  it("falls back to a generic name when nothing usable is left", (): void => {
    expect(cvFileName("???", "en")).toBe("CV-EN.pdf");
    expect(cvFileName("", "")).toBe("CV.pdf");
  });
});
