import {
  type APIResponse,
  type Download,
  expect,
  test,
} from "@playwright/test";
import profileEn from "../content/en/profile.json";
import profileEs from "../content/es/profile.json";
import { cvFileName } from "../src/lib/cv";

const OK_STATUS: number = 200;
const CV_PLACEMENTS: number = 3;
const CV_PATHS: readonly string[] = ["/cv/cv-en.pdf", "/cv/cv-es.pdf"];

test("the English site downloads the English CV with a descriptive file name", async ({
  page,
}): Promise<void> => {
  await page.goto("/en");
  const downloadPromise: Promise<Download> = page.waitForEvent("download");
  await page
    .getByRole("main")
    .getByRole("link", { name: /Download CV/ })
    .first()
    .click();
  const download: Download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(cvFileName(profileEn.name, "en"));
  expect(download.url()).toContain("/cv/cv-en.pdf");
});

test("the Spanish site downloads the Spanish CV", async ({
  page,
}): Promise<void> => {
  await page.goto("/es");
  const downloadPromise: Promise<Download> = page.waitForEvent("download");
  await page
    .getByRole("main")
    .getByRole("link", { name: /Descargar CV/ })
    .first()
    .click();
  const download: Download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(cvFileName(profileEs.name, "es"));
  expect(download.url()).toContain("/cv/cv-es.pdf");
});

test("the files are served by the site", async ({ request }): Promise<void> => {
  for (const file of CV_PATHS) {
    const response: APIResponse = await request.get(file);
    expect(response.status()).toBe(OK_STATUS);
  }
});

test("the CV is offered in the header, the hero and the contact section", async ({
  page,
}): Promise<void> => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/en");
  await expect(page.getByRole("link", { name: /Download CV/ })).toHaveCount(
    CV_PLACEMENTS,
  );
});

test.describe("on a phone", (): void => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("the CV is in the mobile menu", async ({ page }): Promise<void> => {
    await page.goto("/en");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(
      page.getByRole("dialog").getByRole("link", { name: /Download CV/ }),
    ).toBeVisible();
  });
});
