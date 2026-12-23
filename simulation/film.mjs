// Turns a TRUST result (LATA format) into raw grey frames on stdout, one byte per cell:
// 0 is the cold plate, 255 the hot one, and most of the greys go to the well-mixed middle, where 8 bits
// would otherwise be too few to draw smooth contours. Also reports the Nusselt number, to check the physics.
//   node film.mjs convection.lata 480 960 | ffmpeg -f rawvideo -pix_fmt gray -s 480x960 -r 30 -i - ...
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { once } from "node:events";

const W = 1, H = 2;
const file = process.argv[2], NX = Number(process.argv[3]), NY = Number(process.argv[4]);
const dir = dirname(file);

/** Fortran records: length, payload, length. TRUST is built with 64-bit integers. */
function records(name, offset, bytes) {
  const b = readFileSync(join(dir, name));
  const out = Buffer.alloc(bytes);
  let at = offset, n = 0;
  while (n < bytes) {
    const size = Number(b.readBigInt64LE(at));
    assert.equal(Number(b.readBigInt64LE(at + 8 + size)), size, `${name}: broken record`);
    b.copy(out, n, at + 8, at + 8 + size);
    n += size;
    at += size + 16;
  }
  assert.equal(n, bytes, `${name}: unexpected length`);
  return out.buffer.slice(out.byteOffset, out.byteOffset + bytes);
}

// src/scripts/fluid.ts holds its colour steps on this scale.
const grey = (t) => 0.5 + (0.5 * Math.tanh(4.5 * t)) / Math.tanh(2.25);
assert.ok(Math.abs(grey(-0.5)) < 1e-9 && grey(0) === 0.5 && Math.abs(grey(0.5) - 1) < 1e-9);

const frames = [];
let time = 0, nodes, cells;
for (const line of readFileSync(file, "utf8").split("\n")) {
  const [word, name, path] = line.trim().split(/\s+/);
  const get = (k) => line.match(new RegExp(`${k}=(\\S+)`))?.[1];
  if (/^temps$/i.test(word)) time = Number(name);
  if (!/^champ$/i.test(word)) continue;
  const n = get("size") * get("composantes"), offset = Number(get("file_offset") ?? 0);
  if (get("geometrie") !== "dom") continue; // the edges are written too
  if (name === "SOMMETS") nodes = new Float32Array(records(path, offset, n * 4));
  else if (name === "ELEMENTS") cells = { nodes: new BigInt64Array(records(path, offset, n * 8)), per: Number(get("composantes")) };
  else if (/^temperature/i.test(name) && Number(get("size")) === NX * NY) frames.push({ time, path, offset });
}
assert.ok(nodes && cells && frames.length, "nothing to read");

// Where each cell goes in the picture, from its own corners.
const dim = 2, place = new Int32Array(NX * NY), seen = new Uint8Array(NX * NY);
for (let c = 0; c < NX * NY; c++) {
  let x = 0, y = 0;
  for (let k = 0; k < cells.per; k++) {
    const s = Number(cells.nodes[c * cells.per + k]) - 1; // Fortran numbering
    x += nodes[s * dim] / cells.per;
    y += nodes[s * dim + 1] / cells.per;
  }
  place[c] = (NY - 1 - Math.floor((y / H) * NY)) * NX + Math.floor((x / W) * NX);
  assert.equal(seen[place[c]]++, 0, "two cells in one pixel");
}

let min = Infinity, max = -Infinity, hot = 0, cold = 0, late = 0;
for (const f of frames) {
  const t = new Float32Array(records(f.path, f.offset, NX * NY * 4));
  const picture = new Uint8ClampedArray(NX * NY); // the random part above is dithering
  let bottom = 0, top = 0;
  for (let c = 0; c < t.length; c++) {
    const p = place[c];
    min = Math.min(min, t[c]);
    max = Math.max(max, t[c]);
    picture[p] = Math.round(Math.min(1, Math.max(0, grey(t[c]))) * 255 + Math.random() - 0.5);
    if (p >= NX * (NY - 1)) bottom += (0.5 - t[c]) / NX;
    if (p < NX) top += (t[c] + 0.5) / NX;
  }
  // Heat flux at the plates, over the flux by conduction alone (dT / H)
  if (f.time > frames.at(-1).time / 2) {
    const toNusselt = (H / (H / NY / 2));
    hot += bottom * toNusselt;
    cold += top * toNusselt;
    late++;
  }
  if (!process.stdout.write(picture)) await once(process.stdout, "drain");
}
console.error(`${frames.length} frames, t = ${frames[0].time} to ${frames.at(-1).time}`);
console.error(`temperature from ${min.toFixed(3)} to ${max.toFixed(3)} (plates at -0.5 and 0.5)`);
console.error(`Nusselt over the second half: ${(hot / late).toFixed(1)} at the hot plate, ${(cold / late).toFixed(1)} at the cold one`);
