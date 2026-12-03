import { expect, test } from "@playwright/test";
import profile from "../content/en/profile.json";

test("home shows the owner's name and the site metadata", async ({
  page,
}): Promise<void> => {
  await page.goto("/en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    profile.name,
  );
  await expect(page).toHaveTitle(`${profile.name} — ${profile.headline}`);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    profile.pitch,
  );
});
