import {
  type APIResponse,
  expect,
  type Response,
  test,
} from "@playwright/test";

const SITE: string =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const MAX_TITLE_LENGTH: number = 60;
const MAX_DESCRIPTION_LENGTH: number = 160;
const MAX_IMAGE_BYTES: number = 300_000;
const MIN_PROFILE_LINKS: number = 2;
const SITEMAP_ENTRIES: number = 24;
const HTTP_OK: number = 200;
const HTTP_NOT_FOUND: number = 404;
const PAGES_WITH_TITLE: string[] = [
  "/en",
  "/en/projects",
  "/en/projects/shop-api",
  "/en/projects/chat-app",
];

interface PersonData {
  "@type": string;
  sameAs: string[];
}

function present<T>(value: T | null | undefined, name: string): T {
  if (value === null || value === undefined) {
    throw new Error(`Expected ${name} to be present`);
  }
  return value;
}

test.describe("home page metadata", (): void => {
  test("has a title, a description, a canonical and the alternate languages", async ({
    page,
  }): Promise<void> => {
    await page.goto("/en");
    const title: string = await page.title();
    expect(title.length).toBeGreaterThan(0);
    expect(title.length).toBeLessThanOrEqual(MAX_TITLE_LENGTH);
    const description: string = present(
      await page.locator('meta[name="description"]').getAttribute("content"),
      "the description",
    );
    expect(description.length).toBeGreaterThan(0);
    expect(description.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${SITE}/en`,
    );
    await expect(
      page.locator('link[rel="alternate"][hreflang="es"]'),
    ).toHaveAttribute("href", `${SITE}/es`);
    await expect(
      page.locator('link[rel="alternate"][hreflang="en"]'),
    ).toHaveAttribute("href", `${SITE}/en`);
    await expect(
      page.locator('link[rel="alternate"][hreflang="x-default"]'),
    ).toHaveAttribute("href", `${SITE}/en`);
  });

  test("has Open Graph and Twitter tags", async ({ page }): Promise<void> => {
    await page.goto("/en");
    for (const property of [
      "og:title",
      "og:description",
      "og:image",
      "og:url",
      "og:site_name",
    ]) {
      await expect(page.locator(`meta[property="${property}"]`)).toHaveCount(1);
    }
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
  });

  test("describes the owner with structured data", async ({
    page,
  }): Promise<void> => {
    await page.goto("/en");
    const json: string = present(
      await page
        .locator('script[type="application/ld+json"]')
        .first()
        .textContent(),
      "the structured data",
    );
    const data: PersonData = JSON.parse(json);
    expect(data["@type"]).toBe("Person");
    expect(data.sameAs.length).toBeGreaterThanOrEqual(MIN_PROFILE_LINKS);
  });
});

test.describe("project page metadata", (): void => {
  test("has its own title, canonical and social image", async ({
    page,
    request,
  }): Promise<void> => {
    await page.goto("/es/projects/shop-api");
    await expect(page).toHaveTitle(/shop-api/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${SITE}/es/projects/shop-api`,
    );
    await expect(
      page.locator('link[rel="alternate"][hreflang="en"]'),
    ).toHaveAttribute("href", `${SITE}/en/projects/shop-api`);
    const image: string = present(
      await page.locator('meta[property="og:image"]').getAttribute("content"),
      "the social image",
    );
    expect(image).toContain("/es/projects/shop-api/opengraph-image");
    const response: APIResponse = await request.get(new URL(image).pathname);
    expect(response.status()).toBe(HTTP_OK);
    expect(response.headers()["content-type"]).toContain("image/png");
    expect((await response.body()).length).toBeLessThan(MAX_IMAGE_BYTES);
  });
});

test("the home social image is a PNG under 300 KB", async ({
  page,
  request,
}): Promise<void> => {
  await page.goto("/en");
  const image: string = present(
    await page.locator('meta[property="og:image"]').getAttribute("content"),
    "the social image",
  );
  const response: APIResponse = await request.get(new URL(image).pathname);
  expect(response.status()).toBe(HTTP_OK);
  expect(response.headers()["content-type"]).toContain("image/png");
  expect((await response.body()).length).toBeLessThan(MAX_IMAGE_BYTES);
});

test("the sitemap lists every page in both languages, with their translations", async ({
  request,
}): Promise<void> => {
  const response: APIResponse = await request.get("/sitemap.xml");
  expect(response.status()).toBe(HTTP_OK);
  const xml: string = await response.text();
  expect(xml.match(/<loc>/g)).toHaveLength(SITEMAP_ENTRIES);
  expect(xml).toContain(`<loc>${SITE}/en</loc>`);
  expect(xml).toContain(`<loc>${SITE}/es/projects/shop-api</loc>`);
  expect(xml).toContain('hreflang="es"');
});

test("robots.txt points to the sitemap and keeps the API out of the index", async ({
  request,
}): Promise<void> => {
  const response: APIResponse = await request.get("/robots.txt");
  const text: string = await response.text();
  expect(text).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  expect(text).toContain("Disallow: /api/");
});

test("the not found page is not indexed", async ({ page }): Promise<void> => {
  const response: Response | null = await page.goto(
    "/en/this-page-does-not-exist",
  );
  expect(response?.status()).toBe(HTTP_NOT_FOUND);
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
    "content",
    /noindex/,
  );
});

test("every page has a different title", async ({ page }): Promise<void> => {
  const titles: Set<string> = new Set<string>();
  for (const url of PAGES_WITH_TITLE) {
    await page.goto(url);
    titles.add(await page.title());
  }
  expect(titles.size).toBe(PAGES_WITH_TITLE.length);
});
