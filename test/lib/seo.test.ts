import { describe, expect, it } from "vitest";
import {
  absoluteUrl,
  buildAlternates,
  getUrl,
  limitTitle,
  localizedPath,
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  truncate,
} from "@/lib/seo";

const SHORT_LIMIT: number = 50;
const WORD_COUNT: number = 60;
const LONG_TITLE_LENGTH: number = 100;

function siteEnv(value: string): Record<string, string> {
  return Object.fromEntries([["NEXT_PUBLIC_SITE_URL", value]]);
}

describe("getUrl", (): void => {
  it("returns the address without a trailing slash", (): void => {
    expect(getUrl(siteEnv("https://ada.example.dev/"))).toBe(
      "https://ada.example.dev",
    );
    expect(getUrl(siteEnv("http://localhost:3000"))).toBe(
      "http://localhost:3000",
    );
  });

  it("fails naming the variable when it is not set", (): void => {
    expect(() => getUrl({})).toThrow(/NEXT_PUBLIC_SITE_URL/);
    expect(() => getUrl(siteEnv("   "))).toThrow(/NEXT_PUBLIC_SITE_URL/);
  });

  it("fails naming the variable when it is not a valid address", (): void => {
    expect(() => getUrl(siteEnv("ada.example.dev"))).toThrow(
      /NEXT_PUBLIC_SITE_URL/,
    );
  });
});

describe("localizedPath", (): void => {
  it("puts the language before the path", (): void => {
    expect(localizedPath("en", "/projects")).toBe("/en/projects");
    expect(localizedPath("es", "/projects/shop-api")).toBe(
      "/es/projects/shop-api",
    );
  });

  it("maps the home page to the language root, without a trailing slash", (): void => {
    expect(localizedPath("en", "/")).toBe("/en");
    expect(localizedPath("es", "")).toBe("/es");
  });
});

describe("absoluteUrl", (): void => {
  it("joins the site address and a path", (): void => {
    expect(absoluteUrl("https://ada.example.dev", "/en/projects")).toBe(
      "https://ada.example.dev/en/projects",
    );
  });
});

describe("buildAlternates", (): void => {
  const site: string = "https://ada.example.dev";

  it("points the canonical to the current language", (): void => {
    expect(buildAlternates("es", "/projects", site).canonical).toBe(
      "https://ada.example.dev/es/projects",
    );
  });

  it("lists every language and an x-default that points to English", (): void => {
    expect(buildAlternates("es", "/projects", site).languages).toEqual({
      en: "https://ada.example.dev/en/projects",
      es: "https://ada.example.dev/es/projects",
      "x-default": "https://ada.example.dev/en/projects",
    });
  });

  it("works for the home page", (): void => {
    const { canonical, languages } = buildAlternates("en", "/", site);
    expect(canonical).toBe("https://ada.example.dev/en");
    expect(languages.es).toBe("https://ada.example.dev/es");
  });
});

describe("truncate", (): void => {
  it("leaves short text untouched", (): void => {
    expect(truncate("Short text", MAX_DESCRIPTION_LENGTH)).toBe("Short text");
  });

  it("cuts at a word boundary and adds an ellipsis, never exceeding the limit", (): void => {
    const text: string = "word ".repeat(WORD_COUNT).trim();
    const result: string = truncate(text, SHORT_LIMIT);
    expect(result.length).toBeLessThanOrEqual(SHORT_LIMIT);
    expect(result.endsWith("…")).toBe(true);
    expect(result).not.toMatch(/wor…$/);
  });

  it("collapses whitespace and line breaks", (): void => {
    expect(truncate("one\n\n two   three", MAX_DESCRIPTION_LENGTH)).toBe(
      "one two three",
    );
  });

  it("returns an empty string for blank text", (): void => {
    expect(truncate("   ", MAX_DESCRIPTION_LENGTH)).toBe("");
  });
});

describe("limitTitle", (): void => {
  it("keeps titles of up to 60 characters", (): void => {
    expect(limitTitle("A short title")).toBe("A short title");
  });

  it("shortens longer titles to 60 characters", (): void => {
    const result: string = limitTitle("x".repeat(LONG_TITLE_LENGTH));
    expect(result.length).toBeLessThanOrEqual(MAX_TITLE_LENGTH);
    expect(result.endsWith("…")).toBe(true);
  });
});
