import type { Metadata, MetadataRoute } from "next";
import { describe, expect, it } from "vitest";
import {
  type Alternates,
  absoluteUrl,
  buildAlternates,
  buildPageMetadata,
  buildSitemapEntries,
  getUrl,
  limitTitle,
  localizedPath,
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  type PageMetadataInput,
  type PersonJsonLd,
  personJsonLd,
  type SitemapEntry,
  type SitemapProject,
  serializeJsonLd,
  truncate,
} from "@/lib/seo";

const LONG_TITLE_LENGTH: number = 100;
const OVERSIZED_REPEAT: number = 200;
const SHORT_LIMIT: number = 50;
const WORD_COUNT: number = 60;

function siteEnv(value: string): Record<string, string> {
  return Object.fromEntries([["NEXT_PUBLIC_SITE_URL", value]]);
}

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
    const { canonical, languages }: Alternates = buildAlternates(
      "en",
      "/",
      site,
    );
    expect(canonical).toBe("https://ada.example.dev/en");
    expect(languages.es).toBe("https://ada.example.dev/es");
  });
});

describe("buildPageMetadata", (): void => {
  const base: PageMetadataInput = {
    locale: "es",
    path: "/projects",
    title: "Todos los proyectos",
    description: "Una selección de mis proyectos.",
    siteUrl: "https://ada.example.dev",
    siteName: "Ada Lovelace",
  };

  it("includes the title, the description and the alternates", (): void => {
    const metadata: Metadata = buildPageMetadata(base);
    expect(metadata.title).toBe("Todos los proyectos");
    expect(metadata.description).toBe("Una selección de mis proyectos.");
    expect(metadata.alternates?.canonical).toBe(
      "https://ada.example.dev/es/projects",
    );
    expect(metadata.alternates?.languages).toMatchObject({
      en: "https://ada.example.dev/en/projects",
    });
  });

  it("fills Open Graph and Twitter with the same information", (): void => {
    const metadata: Metadata = buildPageMetadata(base);
    expect(metadata.openGraph).toMatchObject({
      type: "website",
      title: "Todos los proyectos",
      description: "Una selección de mis proyectos.",
      url: "https://ada.example.dev/es/projects",
      siteName: "Ada Lovelace",
      locale: "es_AR",
    });
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      title: "Todos los proyectos",
    });
  });

  it("lists the other languages as an alternate Open Graph locale", (): void => {
    expect(buildPageMetadata(base).openGraph).toMatchObject({
      alternateLocale: ["en_US"],
    });
  });

  it("keeps the title and the description within the recommended length", (): void => {
    const metadata: Metadata = buildPageMetadata({
      ...base,
      title: "t".repeat(OVERSIZED_REPEAT),
      description: "d ".repeat(OVERSIZED_REPEAT),
    });
    expect((metadata.title as string).length).toBeLessThanOrEqual(
      MAX_TITLE_LENGTH,
    );
    expect((metadata.description as string).length).toBeLessThanOrEqual(
      MAX_DESCRIPTION_LENGTH,
    );
  });
});

describe("buildSitemapEntries", (): void => {
  const now: Date = new Date("2026-10-16T12:00:00Z");
  const projects: SitemapProject[] = [
    { slug: "shop-api", pushedAt: "2026-09-28T10:00:00Z" },
    { slug: "chat-app", pushedAt: "2026-06-15T10:00:00Z" },
  ];
  const entries: MetadataRoute.Sitemap = buildSitemapEntries({
    siteUrl: "https://ada.example.dev",
    projects,
    now,
  });
  const urls: string[] = entries.map(
    (entry: SitemapEntry): string => entry.url,
  );

  it("lists the name, the projects page and every project in both languages", (): void => {
    expect(entries).toHaveLength(2 * (2 + projects.length));
    for (const locale of ["en", "es"]) {
      expect(urls).toContain(`https://ada.example.dev/${locale}`);
      expect(urls).toContain(`https://ada.example.dev/${locale}/projects`);
      expect(urls).toContain(
        `https://ada.example.dev/${locale}/projects/shop-api`,
      );
    }
  });

  it("points each entry to its translation", (): void => {
    const home: SitemapEntry | undefined = entries.find(
      (entry: SitemapEntry): boolean =>
        entry.url === "https://ada.example.dev/en",
    );
    expect(home?.alternates?.languages).toMatchObject({
      en: "https://ada.example.dev/en",
      es: "https://ada.example.dev/es",
    });
  });

  it("uses the last push as the modification date of a project", (): void => {
    const entry: SitemapEntry | undefined = entries.find(
      (item: SitemapEntry): boolean =>
        item.url.endsWith("/en/projects/chat-app"),
    );
    expect(entry?.lastModified).toEqual(new Date("2026-06-15T10:00:00Z"));
  });

  it("uses the current date for the pages that list things", (): void => {
    const entry: SitemapEntry | undefined = entries.find(
      (item: SitemapEntry): boolean => item.url.endsWith("/en/projects"),
    );
    expect(entry?.lastModified).toEqual(now);
  });

  it("has no repeated address", (): void => {
    expect(new Set(urls).size).toBe(urls.length);
  });
});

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
    expect((): string => getUrl({})).toThrow(/NEXT_PUBLIC_SITE_URL/);
    expect((): string => getUrl(siteEnv("   "))).toThrow(
      /NEXT_PUBLIC_SITE_URL/,
    );
  });

  it("fails naming the variable when it is not a valid address", (): void => {
    expect((): string => getUrl(siteEnv("ada.example.dev"))).toThrow(
      /NEXT_PUBLIC_SITE_URL/,
    );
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

describe("personJsonLd", (): void => {
  it("describes the owner as a schema.org Person", (): void => {
    const data: PersonJsonLd = personJsonLd(
      {
        name: "Ada Lovelace",
        headline: "Full-stack developer",
        links: {
          github: "https://github.com/ada",
          linkedin: "https://www.linkedin.com/in/ada",
        },
      },
      "https://ada.example.dev",
      "en",
    );
    expect(data).toEqual({
      "@context": "https://schema.org",
      "@type": "Person",
      name: "Ada Lovelace",
      jobTitle: "Full-stack developer",
      url: "https://ada.example.dev/en",
      sameAs: ["https://github.com/ada", "https://www.linkedin.com/in/ada"],
    });
  });
});

describe("serializeJsonLd", (): void => {
  it("produces valid JSON", (): void => {
    expect(
      JSON.parse(serializeJsonLd({ "@type": "Person", name: "Ada" })),
    ).toEqual({
      "@type": "Person",
      name: "Ada",
    });
  });

  it("escapes < son that no text can close the script tag", (): void => {
    const html: string = serializeJsonLd({
      name: "</script><script>alert(1)</script>",
    });
    expect(html).not.toContain("</script>");
    expect(html).toContain("\\u003c");
    expect(JSON.parse(html).name).toBe("</script><script>alert(1)</script>");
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
