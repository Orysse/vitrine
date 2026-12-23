// Karplus-Strong plucked strings: a burst of noise goes round a delay line one period long and
// loses a little brightness at each turn. No samples; each note is computed once, when first played.
import { knock } from "./house";

const piano = document.querySelector<HTMLElement>(".piano")!;
const keys = [...piano.querySelectorAll<HTMLButtonElement>("button")];
let audio: AudioContext | undefined;
let out: AudioNode;
const strings = new Map<number, AudioBuffer>();

function pluck(ctx: AudioContext, freq: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, rate * 3, rate);
  const y = buffer.getChannelData(0);
  const n = Math.floor(rate / freq);
  let soft = 0, mean = 0;
  for (let i = 0; i < n; i++) mean += (y[i] = soft += (Math.random() * 2 - 1 - soft) * 0.45) / n;
  for (let i = 0; i < n; i++) y[i] -= mean;
  for (let i = n + 1; i < y.length; i++) y[i] = 0.4985 * (y[i - n] + y[i - n - 1]);
  const fade = rate * 0.2;
  for (let i = 0; i < fade; i++) y[y.length - 1 - i] *= i / fade;
  return buffer;
}

function play(note: number) {
  if (!audio) {
    audio = new AudioContext();
    const limiter = audio.createDynamicsCompressor();
    limiter.connect(audio.destination);
    out = limiter;
  }
  void audio.resume();
  const freq = 261.626 * 2 ** (note / 12);
  if (!strings.has(note)) strings.set(note, pluck(audio, freq));
  const source = audio.createBufferSource();
  source.buffer = strings.get(note)!;
  // The delay line is a whole number of samples plus the filter's half: correct the pitch.
  source.playbackRate.value = freq / (audio.sampleRate / (Math.floor(audio.sampleRate / freq) + 0.5));
  const gain = audio.createGain();
  gain.gain.value = 0.7;
  source.connect(gain).connect(out);
  source.start();
  const key = keys[note];
  key.classList.add("down");
  setTimeout(() => key.classList.remove("down"), 160);
  knock(0.16 - note * 0.006, note % 2 ? 1 : -1);
}

// Sound on press, not on release; the click handler is left to keyboards and assistive tech.
// A note shakes the walls, so keys can move under a still pointer: only a real move plays the next one.
let at = "";
const place = (e: PointerEvent) => `${e.clientX},${e.clientY}`;
piano.addEventListener("pointermove", (e) => (at = place(e)));
piano.addEventListener("pointerdown", (e) => {
  at = place(e);
  const key = (e.target as Element).closest("button");
  if (!key) return;
  key.releasePointerCapture(e.pointerId); // so a finger can slide across the keys
  play(Number(key.dataset.note));
});
piano.addEventListener("pointerover", (e) => {
  const key = (e.target as Element).closest("button");
  if (key && e.buttons & 1 && place(e) !== at) play(Number(key.dataset.note));
});
piano.addEventListener("click", (e) => {
  const key = (e.target as Element).closest("button");
  if (key && e.detail === 0) play(Number(key.dataset.note));
});
// One tab stop, arrows to move along the keys.
piano.addEventListener("keydown", (e) => {
  const i = keys.indexOf(document.activeElement as HTMLButtonElement);
  const move = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
  if (i < 0 || !move) return;
  e.preventDefault();
  const next = keys[(i + move + keys.length) % keys.length];
  keys[i].tabIndex = -1;
  next.tabIndex = 0;
  next.focus();
});
