// The house: four walls (two vertical, two horizontal) held by springs. Opening a room moves the
// springs' rest positions; a wall can also be grabbed and thrown, and the house settles in the
// nearest layout. The same motion rolls the wheels.
// Without JS, or on a small screen, the page is a plain stack with everything visible.
import { startFluid } from "./fluid";

const house = document.querySelector<HTMLElement>(".house")!;
const planes = [...house.querySelectorAll<HTMLElement>("[data-plane]")];
const wide = matchMedia("(min-width: 70rem) and (min-height: 42rem)");
const still = matchMedia("(prefers-reduced-motion: reduce)");
try {
  startFluid(house.querySelector<HTMLElement>(".flow")!, still.matches);
} catch (e) {
  console.warn(e); // the photograph stays, and the rooms must still open
}

// Rest position of each wall, as a share of the screen: [x1, x2, y1, y2].
type Walls = [number, number, number, number];
const layouts: Record<string, Walls> = {
  name: [0.256, 0.767, 0.612, 0.765],
  work: [0.14, 0.29, 0.375, 0.8],
  study: [0.66, 0.83, 0.225, 0.625],
  side: [0.13, 0.43, 0.164, 0.305],
};
const GAP = 0.09; // no room gets thinner than this
let pos: Walls = [0.02, 0.98, 0.02, 0.98]; // the opening: everything slides in from the edges
const vel: Walls = [0, 0, 0, 0];
const goal: Walls = [...layouts.name];
let held: { walls: number[]; x: number; y: number; moved: boolean } | null = null;
let current = "";
let frame = 0;
let before = 0;

function paint() {
  const [x1, x2, y1, y2] = pos;
  const w = innerWidth, h = innerHeight;
  house.style.gridTemplateColumns = `${x1 * w}px ${(x2 - x1) * w}px minmax(0, 1fr)`;
  house.style.gridTemplateRows = `${y1 * h}px ${(y2 - y1) * h}px minmax(0, 1fr)`;
  house.style.setProperty("--roll", `${((x1 + x2) * w) / 160}rad`);
}

function step(now: number) {
  const dt = Math.min(0.032, (now - before) / 1000 || 0.016);
  before = now;
  const n = 8; // small fixed steps keep stiff springs stable
  for (let s = 0; s < n; s++)
    for (let i = 0; i < 4; i++) {
      const grabbed = held?.walls.includes(i);
      const k = grabbed ? 1400 : 150, c = grabbed ? 62 : 17.5;
      vel[i] += ((goal[i] - pos[i]) * k - vel[i] * c) * (dt / n);
      pos[i] += vel[i] * (dt / n);
    }
  // Walls may overshoot, never cross.
  for (const a of [0, 2]) {
    pos[a] = Math.min(0.97, Math.max(0.02, pos[a]));
    pos[a + 1] = Math.min(0.98, Math.max(pos[a] + 0.01, pos[a + 1]));
  }
  paint();
  const moving = vel.some((v) => Math.abs(v) > 0.0005) || goal.some((g, i) => Math.abs(g - pos[i]) > 0.0002);
  if (moving || held) frame = requestAnimationFrame(step);
  else {
    frame = 0;
    pos = [...goal];
    paint();
  }
}
function wake() {
  if (!wide.matches) return;
  if (still.matches) {
    pos = [...goal];
    paint();
  } else if (!frame) {
    before = performance.now();
    frame = requestAnimationFrame(step);
  }
}

/** A knock on the walls, 0 to 1: the piano uses it. */
export function knock(force: number, side: number) {
  if (still.matches || !wide.matches) return;
  vel[0] += force * side;
  vel[1] -= force * side * 0.6;
  vel[2] -= force;
  wake();
}

function open(name: string, address = true) {
  layouts[name].forEach((v, i) => (goal[i] = v));
  if (name !== current) {
    current = house.dataset.open = name;
    for (const p of planes) {
      p.classList.toggle("open", p.dataset.plane === name);
      p.querySelector("button")!.setAttribute("aria-expanded", String(p.dataset.plane === name));
    }
    const hash = planes.find((p) => p.dataset.plane === name)!.id;
    if (address) history.replaceState(null, "", hash ? `#${hash}` : location.pathname);
    // Changing language keeps the same room open.
    const other = house.querySelector<HTMLAnchorElement>("a[hreflang]")!;
    other.hash = hash;
  }
  wake();
}

const roomInUrl = () =>
  (location.hash && document.getElementById(location.hash.slice(1))?.closest<HTMLElement>("[data-plane]")?.dataset.plane) || "name";

function layout() {
  for (const p of planes) p.querySelector("button")!.disabled = !wide.matches;
  if (wide.matches) {
    open(current || roomInUrl(), false);
    paint();
  } else stack();
}
function stack() {
  cancelAnimationFrame(frame);
  frame = 0;
  held = null;
  current = "";
  house.removeAttribute("data-open");
  house.removeAttribute("style");
  for (const p of planes) p.querySelector("button")!.removeAttribute("aria-expanded");
}

// Grabbing. The house is a pinwheel, so each wall only exists along part of the screen.
function wallsAt(x: number, y: number): number[] {
  const [x1, x2, y1, y2] = [pos[0] * innerWidth, pos[1] * innerWidth, pos[2] * innerHeight, pos[3] * innerHeight];
  const near = (a: number, b: number) => Math.abs(a - b) < 9;
  const hit: number[] = [];
  if (near(x, x1) && y > y1 - 9) hit.push(0);
  if (near(x, x2) && y < y2 + 9) hit.push(1);
  if (near(y, y1) && x < x2 + 9) hit.push(2);
  if (near(y, y2) && x > x1 - 9) hit.push(3);
  return hit;
}
let swallow = false; // the click that ends a drag must not open the room under the pointer
house.addEventListener("pointerdown", (e) => {
  swallow = false;
  if (!wide.matches || e.button) return;
  const walls = wallsAt(e.clientX, e.clientY);
  if (!walls.length) return;
  e.preventDefault();
  held = { walls, x: e.clientX, y: e.clientY, moved: false };
});
house.addEventListener("pointermove", (e) => {
  if (!wide.matches) return;
  if (!held) {
    const w = wallsAt(e.clientX, e.clientY);
    const x = w.some((i) => i < 2), y = w.some((i) => i > 1);
    house.dataset.grab = x && y ? "xy" : x ? "x" : y ? "y" : "";
    return;
  }
  if (!held.moved && Math.hypot(e.clientX - held.x, e.clientY - held.y) > 4) {
    held.moved = true;
    house.setPointerCapture(e.pointerId); // not on press: it would steal the click of a plain press
  }
  if (!held.moved) return;
  for (const i of held.walls) {
    const a = i < 2 ? 0 : 2;
    const v = i < 2 ? e.clientX / innerWidth : e.clientY / innerHeight;
    goal[i] = Math.min(1 - GAP * (a + 2 - i), Math.max(GAP * (i - a + 1), v));
    // Pushing one wall into its neighbour pushes the neighbour.
    if (i === a) goal[a + 1] = Math.max(goal[a + 1], goal[a] + GAP);
    else goal[a] = Math.min(goal[a], goal[a + 1] - GAP);
  }
  wake();
});
function release() {
  if (!held) return;
  const { walls, moved } = held;
  held = null;
  if (!moved) return;
  swallow = true;
  // Where the throw would land, compared on the walls that were actually held.
  const far = (l: Walls) => Math.hypot(...walls.map((i) => l[i] - (pos[i] + vel[i] * 0.22)));
  open(Object.keys(layouts).reduce((a, b) => (far(layouts[b]) < far(layouts[a]) ? b : a)));
}
house.addEventListener("pointerup", release);
house.addEventListener("pointercancel", release);

house.addEventListener("click", (e) => {
  if (swallow) return void (swallow = false);
  const p = (e.target as Element).closest<HTMLElement>("[data-plane]");
  if (p && wide.matches && !p.classList.contains("open")) open(p.dataset.plane!);
});
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && wide.matches) open("name");
});
addEventListener("hashchange", () => wide.matches && open(roomInUrl(), false));
addEventListener("resize", () => wide.matches && paint());
wide.addEventListener("change", layout);
addEventListener("beforeprint", stack); // on paper, every room is open
addEventListener("afterprint", layout); // the address still holds the room
layout();

// Homelab: the running node restarts, its work moves to another one, and it comes back blank.
const reboot = house.querySelector<HTMLElement>(".reboot")!;
reboot.addEventListener("click", () => {
  const nodes = [...reboot.querySelectorAll("rect:not(.c0)")];
  const from = nodes.findIndex((n) => n.classList.contains("c2"));
  const to = (from + 1 + Math.floor(Math.random() * (nodes.length - 1))) % nodes.length;
  nodes[from].setAttribute("class", "c1 down");
  nodes[to].setAttribute("class", "c2");
  nodes[from].addEventListener("animationend", () => nodes[from].classList.remove("down"), { once: true });
});
