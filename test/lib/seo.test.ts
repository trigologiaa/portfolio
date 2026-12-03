import { describe, expect, it } from "vitest";
import { absoluteUrl, getUrl, localizedPath } from "@/lib/seo";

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
