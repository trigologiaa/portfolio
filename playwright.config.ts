// biome-ignore-all lint: Playwright config file
import { defineConfig, devices } from "@playwright/test";

const port: number = 3000;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["html", { open: "never" }], ["list"]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "pnpm build && pnpm start",
    env: {
      CONTACT_DRY_RUN: "1",
      GH_DATA_SOURCE: "fixture",
      NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
    },
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
