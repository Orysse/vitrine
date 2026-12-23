import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

const desktop = { width: 1440, height: 900 };
const openPlane = (page: Page) => page.locator(".plane.open");
const settled = (page: Page) =>
  expect
    .poll(async () => {
      const x = () => page.evaluate(() => document.querySelector<HTMLElement>(".house")!.style.cssText);
      const a = await x();
      await page.waitForTimeout(60);
      return a === (await x());
    })
    .toBe(true);

for (const width of [320, 390, 1024, 1440]) {
  test(`no horizontal scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const route of ["/", "/en/", "/404.html"]) {
      await page.goto(route);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });
}

test("rooms open from the keyboard, one at a time, and Escape goes home", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/");
  const work = page.locator("[data-plane=work] h2 button");
  await expect(page.getByRole("heading", { name: "CEA Saclay" })).toHaveCount(0); // closed rooms are not read out
  await work.focus();
  await page.keyboard.press("Enter");
  await expect(work).toHaveAttribute("aria-expanded", "true");
  await expect(openPlane(page)).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "CEA Saclay" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(openPlane(page)).toHaveAttribute("data-plane", "name");
});

test("a link to an entry opens its room, and the room survives a change of language", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/homelab/");
  await expect(openPlane(page)).toHaveAttribute("data-plane", "side");
  await page.locator("[data-plane=study] h2 button").click();
  await expect(page).toHaveURL(/#etudes$/);
  await page.locator("a[hreflang=en]").click();
  await expect(page).toHaveURL(/\/en\/#etudes$/);
  await expect(openPlane(page)).toHaveAttribute("data-plane", "study");
});

test("throwing a wall opens the room it makes space for", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/");
  await settled(page);
  const wall = (await page.locator("[data-plane=work]").boundingBox())!.x;
  await page.mouse.move(wall, 200);
  await page.mouse.down();
  await page.mouse.move(wall - 300, 200, { steps: 5 });
  await page.mouse.move(420, 200, { steps: 5 });
  await expect(openPlane(page)).toHaveAttribute("data-plane", "name"); // nothing opens while holding
  await page.mouse.up();
  await expect(openPlane(page)).toHaveAttribute("data-plane", "work");
  await settled(page);
  expect(Math.abs((await page.locator("[data-plane=work]").boundingBox())!.x - 0.29 * 1440)).toBeLessThan(2);
});

test("the piano has one tab stop and plays from the keyboard", async ({ page }) => {
  await page.goto("/#music");
  const keys = page.locator(".piano button");
  await expect(keys).toHaveCount(12);
  await expect(page.locator(".piano button[tabindex='0']")).toHaveCount(1);
  await expect(keys.first()).toBeVisible();
  await keys.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(keys.nth(1)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(keys.nth(1)).toHaveClass(/down/);
});

test("a held key plays alone, and sliding plays the next one", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/#music");
  await expect(page.locator(".piano")).toBeVisible();
  await settled(page);
  await page.evaluate(() => {
    const log: string[] = ((window as unknown as { played: string[] }).played = []);
    new MutationObserver((ms) => {
      for (const m of ms) {
        const key = m.target as HTMLElement;
        if (key.classList.contains("down")) log.push(key.dataset.note!);
      }
    }).observe(document.querySelector(".piano")!, { subtree: true, attributeFilter: ["class"] });
  });
  const played = () => page.evaluate(() => (window as unknown as { played: string[] }).played);
  const e = (await page.locator("[data-note='4']").boundingBox())!;
  await page.mouse.move(e.x + 2, e.y + e.height - 8); // on the edge, where the shaking showed
  await page.mouse.down();
  await page.waitForTimeout(500);
  expect(await played()).toEqual(["4"]);
  await page.mouse.move(e.x + e.width * 1.5, e.y + e.height - 8);
  await expect.poll(played).toEqual(["4", "5"]);
  await page.mouse.up();
});

test("restarting a node moves the work to another one", async ({ page }) => {
  await page.goto("/#homelab");
  const running = () =>
    page.evaluate(() => [...document.querySelectorAll(".reboot rect:not(.c0)")].map((r) => r.classList.contains("c2")).indexOf(true));
  const before = await running();
  await page.locator(".reboot").click();
  expect(await running()).not.toBe(before);
  await expect(page.locator(".reboot .c2")).toHaveCount(1);
});

for (const size of [{ width: 1120, height: 672 }, { width: 1280, height: 720 }, { width: 1920, height: 1080 }]) {
  test(`no text is cut off at ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const lang of ["/", "/en/"]) {
      await page.goto(lang);
      for (const plane of ["name", "work", "study", "side"]) {
        if (plane !== "name") await page.locator(`[data-plane=${plane}] h2 button`).click();
        const cut = await page.evaluate(() => {
          const box = document.querySelector(".plane.open")!.getBoundingClientRect();
          return [...document.querySelectorAll(".plane.open :is(.room p, h3, h1 button, h2 button)")]
            .filter((e) => {
              const r = e.getBoundingClientRect();
              return r.right > box.right + 1 || r.bottom > box.bottom + 1 || r.top < box.top - 1;
            })
            .map((e) => e.textContent!.slice(0, 40));
        });
        expect(cut, `${lang} ${plane}`).toEqual([]);
      }
    }
  });
}

test("without JavaScript everything is on the page", async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto("/");
  for (const name of ["CEA Saclay", "EPITA", "Homelab"])
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
});

test("a plain click right next to a wall still opens the room", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/");
  await settled(page);
  const study = (await page.locator("[data-plane=study]").boundingBox())!;
  await page.mouse.click(study.x + study.width - 4, study.y + study.height / 2);
  await expect(openPlane(page)).toHaveAttribute("data-plane", "study");
});

test("walls can be dragged by touch: the browser does not pan", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/");
  const pans = () =>
    page.evaluate(() =>
      [...document.querySelectorAll(".house, .house *")].filter((e) => !["none", "pinch-zoom"].includes(getComputedStyle(e).touchAction)).length);
  await expect.poll(pans).toBe(0);
});

test("printing shows every room, then the house comes back", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/#etudes");
  await expect(openPlane(page)).toHaveAttribute("data-plane", "study");
  await page.evaluate(() => dispatchEvent(new Event("beforeprint")));
  for (const room of await page.locator(".room").all()) await expect(room).toBeVisible();
  await expect(page.locator(".house")).toHaveCSS("display", "block");
  await page.evaluate(() => dispatchEvent(new Event("afterprint")));
  await expect(openPlane(page)).toHaveAttribute("data-plane", "study");
});

test("a broken shader leaves the rooms working", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => {
      throw new Error("no shader");
    };
  });
  await page.goto("/");
  await page.locator("[data-plane=work] h2 button").click();
  await expect(openPlane(page)).toHaveAttribute("data-plane", "work");
});
