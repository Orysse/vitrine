// The house: four walls (two vertical, two horizontal) held by springs. Opening a room moves the
// springs' rest positions; a wall can also be grabbed and thrown, and the house settles in the
// nearest layout. The disc and the orange have their own inertia: each opening spins them the same way,
// a dragged wall drives them, and friction stops them.
// A phone held upright gets the same house on another plan: the name on top, study and work side by
// side, the rest below, contact at the foot. Without JS, or on any other screen, the page is a plain
// stack with everything visible.
import { startFluid } from "./fluid";

const house = document.querySelector<HTMLElement>(".house")!;
const planes = [...house.querySelectorAll<HTMLElement>("[data-plane]")];
const wide = matchMedia("(min-width: 70rem) and (min-height: 42rem)");
const tall = matchMedia("(orientation: portrait) and (max-width: 69.99rem) and (min-width: 21rem) and (min-height: 32rem)");
const still = matchMedia("(prefers-reduced-motion: reduce)");
try {
  startFluid(house.querySelector<HTMLElement>(".flow")!, still.matches);
} catch (e) {
  console.warn(e); // the photograph stays, and the rooms must still open
}

// Rest position of each wall, as a share of the screen: [x1, x2, y1, y2], or [x, y1, y2, y3] upright.
type Walls = [number, number, number, number];
const flat: Record<string, Walls> = {
  name: [0.256, 0.767, 0.612, 0.765],
  work: [0.14, 0.29, 0.375, 0.8],
  study: [0.66, 0.83, 0.225, 0.625],
  side: [0.13, 0.43, 0.164, 0.305],
};
let layouts = flat;
let lines = [[0, 1], [2, 3]]; // the walls of each axis, in order
const GAP = 0.06; // no room gets thinner than this
let plan: "wide" | "tall" | "" = "";
let pos: Walls = [0.02, 0.98, 0.02, 0.98]; // the opening: everything slides in from the edges
const vel: Walls = [0, 0, 0, 0];
let roll = 0, spin = 0; // angle and speed of the wheels, in radians
const goal: Walls = [...layouts.name];
let held: { walls: number[]; x: number; y: number; moved: boolean } | null = null;
let current = "";
let frame = 0;
let before = 0;

// Upright, the closed rooms are strips and the rest goes to the open one; name and contact take what their text needs.
function upright(): Record<string, Walls> {
  const w = innerWidth, h = innerHeight, strip = Math.max(48, h * 0.06);
  house.style.setProperty("--strip", `${strip}px`);
  const room = house.querySelector<HTMLElement>(".name .room")!;
  const foot = 1 - house.querySelector<HTMLElement>(".core nav")!.offsetHeight / h;
  const s = strip / h, x = strip / w, rest = foot - Math.max(64 / h, 0.1);
  const top = Math.min((room.offsetTop + room.offsetHeight + 20) / h, rest - 2 * s);
  house.style.setProperty("--home", `${(rest - top) * h}px`); // height of the work room, closed and open
  house.style.setProperty("--open", `${(foot - 2 * s) * h}px`);
  return {
    name: [0.28, top, rest, foot],
    work: [x, s, foot - s, foot],
    study: [1 - x, s, foot - s, foot],
    side: [0.4, s, 2 * s, foot],
  };
}

function paint() {
  const w = innerWidth, h = innerHeight;
  house.style.setProperty("--roll", `${roll}rad`);
  if (plan === "tall") {
    const [x, y1, y2, y3] = pos;
    house.style.gridTemplateColumns = `${x * w}px minmax(0, 1fr)`;
    house.style.gridTemplateRows = `${y1 * h}px ${(y2 - y1) * h}px ${(y3 - y2) * h}px minmax(0, 1fr)`;
    return;
  }
  const [x1, x2, y1, y2] = pos;
  house.style.gridTemplateColumns = `${x1 * w}px ${(x2 - x1) * w}px minmax(0, 1fr)`;
  house.style.gridTemplateRows = `${y1 * h}px ${(y2 - y1) * h}px minmax(0, 1fr)`;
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
  for (const line of lines)
    line.forEach((i, n) => (pos[i] = Math.min(0.98 - 0.01 * (line.length - 1 - n), Math.max(n ? pos[i - 1] + 0.01 : 0.02, pos[i]))));
  if (held?.moved) {
    const i = held.walls[0], speed = vel[i] * (lines[0].includes(i) ? innerWidth : innerHeight);
    spin += (Math.min(14, Math.max(-14, speed / 120)) - spin) * Math.min(1, dt * 10);
  } else spin = Math.sign(spin) * Math.max(0, Math.abs(spin) * Math.exp(-dt / 0.8) - 2.2 * dt);
  roll += spin * dt;
  paint();
  const moving = spin !== 0 || vel.some((v) => Math.abs(v) > 0.0005) || goal.some((g, i) => Math.abs(g - pos[i]) > 0.0002);
  if (moving || held) frame = requestAnimationFrame(step);
  else {
    frame = 0;
    pos = [...goal];
    paint();
  }
}
function wake() {
  if (!plan) return;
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
  if (still.matches || !plan) return;
  vel[0] += force * side;
  vel[1] -= force * side * 0.6;
  vel[2] -= force;
  wake();
}

// Upright, the text covers most of the simulation: this lifts the red panel.
const more = house.querySelector<HTMLButtonElement>(".more")!;
function whole(on: boolean) {
  more.closest(".work")!.classList.toggle("whole", on);
  more.setAttribute("aria-pressed", String(on));
  more.textContent = on ? more.dataset.less! : more.dataset.more!;
}
more.addEventListener("click", () => whole(more.getAttribute("aria-pressed") === "false"));

function open(name: string, address = true) {
  layouts[name].forEach((v, i) => (goal[i] = v));
  if (name !== current) {
    whole(false);
    if (!still.matches) {
      const way = Math.abs(spin) > 1 ? spin : goal[0] - pos[0];
      spin = (way < 0 ? -1 : 1) * Math.max(10, Math.abs(spin));
    }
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

// Upright there is room for one side entry at a time, picked by its shape.
const tabs = [...house.querySelectorAll<HTMLElement>("[data-entry]")];
function pick(id: string, address = true) {
  for (const t of tabs) {
    t.setAttribute("aria-pressed", String(t.dataset.entry === id));
    document.getElementById(t.dataset.entry!)!.classList.toggle("picked", t.dataset.entry === id);
  }
  if (address) history.replaceState(null, "", `#${id}`);
}

function roomInUrl() {
  const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
  if (tabs.some((t) => t.dataset.entry === target?.id)) pick(target!.id, false);
  return target?.closest<HTMLElement>("[data-plane]")?.dataset.plane || "name";
}

function layout() {
  const before = plan;
  plan = wide.matches ? "wide" : tall.matches ? "tall" : "";
  for (const p of planes) p.querySelector("button")!.disabled = !plan;
  for (const t of tabs) t.tabIndex = plan === "tall" ? 0 : -1; // elsewhere the shapes are only decoration
  tabs[0].parentElement!.setAttribute("aria-hidden", String(plan !== "tall"));
  if (!plan) return stack();
  const room = current || roomInUrl();
  lines = plan === "wide" ? [[0, 1], [2, 3]] : [[0], [1, 2, 3]];
  house.dataset.open = room; // the upright plan is measured on the page, so its styles must be on
  layouts = plan === "wide" ? flat : upright();
  if (before && before !== plan) pos = [...layouts[room]];
  else if (!before && plan === "tall") pos = [0.02, 0.02, 0.5, 0.98];
  open(room, false);
  paint();
}
function stack() {
  whole(false);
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
  const near = (a: number, b: number) => Math.abs(a - b) < 9;
  const hit: number[] = [];
  if (plan === "tall") {
    const [y1, y2] = [pos[1] * innerHeight, pos[2] * innerHeight];
    if (near(x, pos[0] * innerWidth) && y > y1 - 9 && y < y2 + 9) hit.push(0);
    for (const i of lines[1]) if (near(y, pos[i] * innerHeight)) hit.push(i);
    return hit;
  }
  const [x1, x2, y1, y2] = [pos[0] * innerWidth, pos[1] * innerWidth, pos[2] * innerHeight, pos[3] * innerHeight];
  if (near(x, x1) && y > y1 - 9) hit.push(0);
  if (near(x, x2) && y < y2 + 9) hit.push(1);
  if (near(y, y1) && x < x2 + 9) hit.push(2);
  if (near(y, y2) && x > x1 - 9) hit.push(3);
  return hit;
}
let swallow = false; // the click that ends a drag must not open the room under the pointer
house.addEventListener("pointerdown", (e) => {
  swallow = false;
  if (!plan || e.button) return;
  const walls = wallsAt(e.clientX, e.clientY);
  if (!walls.length) return;
  e.preventDefault();
  held = { walls, x: e.clientX, y: e.clientY, moved: false };
});
house.addEventListener("pointermove", (e) => {
  if (!plan) return;
  if (!held) {
    const w = wallsAt(e.clientX, e.clientY);
    const x = w.some((i) => lines[0].includes(i)), y = w.some((i) => lines[1].includes(i));
    house.dataset.grab = x && y ? "xy" : x ? "x" : y ? "y" : "";
    return;
  }
  if (!held.moved && Math.hypot(e.clientX - held.x, e.clientY - held.y) > 4) {
    held.moved = true;
    house.setPointerCapture(e.pointerId); // not on press: it would steal the click of a plain press
  }
  if (!held.moved) return;
  for (const i of held.walls) {
    const line = lines[0].includes(i) ? lines[0] : lines[1], n = line.indexOf(i);
    const v = line === lines[0] ? e.clientX / innerWidth : e.clientY / innerHeight;
    goal[i] = Math.min(1 - GAP * (line.length - n), Math.max(GAP * (n + 1), v));
    // Pushing one wall into its neighbour pushes the neighbour.
    for (const j of line.slice(n + 1)) goal[j] = Math.max(goal[j], goal[j - 1] + GAP);
    for (const j of line.slice(0, n).reverse()) goal[j] = Math.min(goal[j], goal[j + 1] - GAP);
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
  open(Object.keys(layouts).reduce((a, b) => (far(layouts[b]) < far(layouts[a]) ? b : a), current));
}
house.addEventListener("pointerup", release);
house.addEventListener("pointercancel", release);

house.addEventListener("click", (e) => {
  if (swallow) return void (swallow = false);
  const p = (e.target as Element).closest<HTMLElement>("[data-plane]");
  if (p && plan && !p.classList.contains("open")) open(p.dataset.plane!);
  const tab = (e.target as Element).closest<HTMLElement>("[data-entry]");
  if (tab && plan === "tall") pick(tab.dataset.entry!);
});
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && plan) open("name");
});
addEventListener("hashchange", () => plan && open(roomInUrl(), false));
addEventListener("resize", () => plan && layout());
wide.addEventListener("change", layout);
tall.addEventListener("change", layout);
void document.fonts.ready.then(() => plan === "tall" && layout()); // text sizes the upright plan
addEventListener("beforeprint", stack); // on paper, every room is open
addEventListener("afterprint", layout); // the address still holds the room
pick(tabs[0].dataset.entry!, false);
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
