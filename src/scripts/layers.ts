// Scroll feel. The hero holds while the experience slides over it; after that nothing holds:
// each section's content arrives a little late and catches up as the section comes into view.
// Values are custom properties set through the CSSOM, so the CSP stays strict.
// Without this script, or with reduced motion, the page scrolls flat.
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const sections = [...document.querySelectorAll<HTMLElement>("main > section")];
const [hero, next] = sections;
let queued = false;

function tick(): void {
  queued = false;
  if (hero && next) {
    const covered = (hero.getBoundingClientRect().bottom - next.getBoundingClientRect().top) / (hero.offsetHeight || 1);
    hero.style.setProperty("--cover", Math.max(0, Math.min(1, covered)).toFixed(3));
  }
  for (const el of sections.slice(1)) {
    // 0 when the section's top is at the bottom of the screen, 1 once it has risen 60% of it.
    const p = Math.max(0, Math.min(1, (innerHeight - el.getBoundingClientRect().top) / (innerHeight * 0.6)));
    el.style.setProperty("--enter", (1 - (1 - p) ** 2).toFixed(3)); // ease-out: settles softly
  }
}

function onScroll(): void {
  if (!queued && motion.matches) {
    queued = true;
    requestAnimationFrame(tick);
  }
}

function toggle(): void {
  document.documentElement.classList.toggle("layered", motion.matches);
  if (motion.matches) tick();
}

// Only the home page has a hero to hold; the detail pages scroll flat.
if (hero?.classList.contains("hero") && next) {
  toggle();
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  motion.addEventListener("change", toggle);
}
