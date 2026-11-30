// @vitest-environment node
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  cvFileName,
  formatFileSize,
  getCvInfo,
  findMissingCvFiles,
} from "@/lib/cv";

const BYTES_PER_KILOBYTE: number = 1024;
const BYTES_PER_MEGABYTE: number = BYTES_PER_KILOBYTE * BYTES_PER_KILOBYTE;
const SMALL_FILE_BYTES: number = 512;
const CV_KILOBYTES: number = 120;
const SPANISH_CV_KILOBYTES: number = 90;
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

describe("getCvInfo", (): void => {
  function folderWith(files: Record<string, number>): string {
    const directory: string = mkdtempSync(path.join(tmpdir(), "portfolio-cv"));
    for (const [name, size] of Object.entries(files)) {
      writeFileSync(path.join(directory, name), Buffer.alloc(size));
    }
    return directory;
  }

  it("describes the CV of the requested language", (): void => {
    const directory: string = folderWith({
      "cv-en.pdf": CV_KILOBYTES * BYTES_PER_KILOBYTE,
      "cv-es.pdf": SPANISH_CV_KILOBYTES * BYTES_PER_KILOBYTE,
    });
    expect(getCvInfo(directory, "en", "Ada Lovelace")).toEqual({
      href: "/cv/cv-en.pdf",
      fileName: "CV-Ada-Lovelace-EN.pdf",
      sizeLabel: "120 KB",
    });
    expect(getCvInfo(directory, "es", "Ada Lovelace")?.sizeLabel).toBe("90 KB");
  });

  it("returns null when that language has no CV, even if the other one exists", (): void => {
    const directory: string = folderWith({ "cv-es.pdf": 1000 });
    expect(getCvInfo(directory, "en", "Ada Lovelace")).toBeNull();
  });

  it("returns null when the folder does not exist", (): void => {
    expect(getCvInfo("/nonexistent/folder", "en", "Ada Lovelace")).toBeNull();
  });

  it("returns null for an empty file", (): void => {
    const directory: string = folderWith({ "cv-en.pdf": 0 });
    expect(getCvInfo(directory, "en", "Ada Lovelace")).toBeNull();
  });

  it("does not look for anything outside the folder for an odd language", (): void => {
    const directory: string = folderWith({ "cv-en.pdf": 1000 });
    expect(getCvInfo(directory, "../en", "Ada Lovelace")).toBeNull();
  });
});

describe("findMissingCvFiles", (): void => {
  it("lists the CV files that do not exist, by language", (): void => {
    const directory: string = mkdtempSync(path.join(tmpdir(), "portfolio-cv-"));
    writeFileSync(path.join(directory, "cv-en.pdf"), Buffer.alloc(10));
    expect(findMissingCvFiles(directory, ["en", "es"])).toEqual([
      "public/cv/cv-es.pdf",
    ]);
  });

  it("returns an empty list when both exist", (): void => {
    const directory: string = mkdtempSync(path.join(tmpdir(), "portfolio-cv-"));
    writeFileSync(path.join(directory, "cv-en.pdf"), Buffer.alloc(10));
    writeFileSync(path.join(directory, "cv-es.pdf"), Buffer.alloc(10));
    expect(findMissingCvFiles(directory, ["en", "es"])).toEqual([]);
  });

  it("lists everything when the folder does not exist", (): void => {
    expect(findMissingCvFiles("/nonexistent/folder", ["en", "es"])).toEqual([
      "public/cv/cv-en.pdf",
      "public/cv/cv-es.pdf",
    ]);
  });
});
