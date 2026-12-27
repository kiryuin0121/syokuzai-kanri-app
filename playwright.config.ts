import { defineConfig, devices } from "@playwright/test";

/** BASE_URL を渡すと、公開した環境に対して動かす */
const baseURL = process.env.BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  // 1つだけ動かす印の消し忘れで、ほかのテストが飛ばされないようにする
  forbidOnly: !!process.env.CI,
  workers: 2,
  reporter: "list",
  use: {
    actionTimeout: 10_000,
    baseURL,
    // 入っている Chromium を使いたい時は、そのパスを渡す
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
    trace: "retain-on-failure",
  },
  projects: [
    // 画面を開かず、API だけを確かめる
    { name: "api", testMatch: /isolation\.spec\.ts/ },
    {
      name: "sp",
      testMatch: /(sp|auth|error)\.spec\.ts/,
      use: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 } },
    },
    {
      // iPhone Duo を開いて横にした、Safari の表示の大きさ
      name: "duo",
      testMatch: /(duo|error)\.spec\.ts/,
      use: { ...devices["Pixel 7"], viewport: { width: 951, height: 585 } },
    },
    {
      name: "pc",
      testMatch: /(pc|auth|error)\.spec\.ts/,
      use: {
        actionTimeout: 10_000,
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "npm run dev",
        url: `${baseURL}/login`,
        reuseExistingServer: true,
      },
});
