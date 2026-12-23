import { test, expect } from "./fixtures";

for (const route of ["/", "/en/"]) {
  test(`${route} loads without console error`, async ({ page }) => {
    const res = await page.goto(route);
    expect(res?.status()).toBe(200);
    await expect(page.locator("main")).toBeAttached();
  });
}

test("healthz answers ok", async ({ request }) => {
  const res = await request.get("/healthz");
  expect(res.status()).toBe(200);
  expect(await res.text()).toBe("ok\n");
});

test("the TRUST film is served as a video, and the CSP lets the page play it", async ({ request }) => {
  const res = await request.get("/convection.webm");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("video/webm");
  expect(res.headers()["content-security-policy"]).toContain("media-src 'self'");
});
