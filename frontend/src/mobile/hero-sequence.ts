import { acceptedMark, codeMark, columns, emptyGrid, formatGrid, globe, rows, sourceLength, terminal } from "./hero-art";

export const sequenceDuration = 11_250;
export const frameInterval = 50;
export type HeroScene = "code-mark" | "scatter" | "globe" | "typing" | "accepted";

type Frame = { readonly scene: HeroScene; readonly text: string };
type Point = { readonly x: number; readonly y: number };
type Glyph = Point & { readonly symbol: string };
type DrawnScene = Exclude<HeroScene, "scatter">;
type SignalBurst = { readonly at: number; readonly row: number; readonly shift: number };

const punctuation = ".:+*";
const globeStart = 2_050;
const globeEnd = 4_100;
const typingStart = 4_900;
const typingEnd = 7_600;
const acceptedStart = 8_400;
const acceptedEnd = 10_450;
const globeAngle = -0.75;
const signalInk = "~:/+";
const burstDuration = 3 * frameInterval;
const signalBursts: Record<DrawnScene, readonly SignalBurst[]> = {
  "code-mark": [
    { at: 200, row: 6, shift: 3 },
    { at: 500, row: 13, shift: -4 },
    { at: 800, row: 9, shift: 5 },
  ],
  globe: [
    { at: 250, row: 6, shift: -3 },
    { at: 650, row: 13, shift: 3 },
    { at: 1_050, row: 9, shift: -4 },
    { at: 1_550, row: 11, shift: 4 },
  ],
  typing: [
    { at: 250, row: 4, shift: 2 },
    { at: 700, row: 7, shift: -3 },
    { at: 1_150, row: 13, shift: 2 },
    { at: 1_750, row: 11, shift: -2 },
    { at: 2_250, row: 16, shift: 3 },
  ],
  accepted: [
    { at: 200, row: 7, shift: -4 },
    { at: 650, row: 13, shift: 5 },
    { at: 1_100, row: 10, shift: -3 },
    { at: 1_550, row: 6, shift: 4 },
  ],
};

function glyphs(text: string): Glyph[] {
  return text.split("\n").flatMap((line, y) => [...line].flatMap((symbol, x) =>
    symbol === " " ? [] : [{ x, y, symbol }],
  ));
}

function noise(index: number) {
  const bits = Math.imul(index + 1, 0x9e3779b9);
  return ((bits ^ (bits >>> 16)) >>> 0) / 0x100000000;
}

function mix(from: number, to: number, amount: number) {
  return from + (to - from) * amount;
}

function mixPoint(from: Point, to: Point, amount: number): Point {
  return { x: mix(from.x, to.x, amount), y: mix(from.y, to.y, amount) };
}

function makeTransition(from: string, to: string, seed: number) {
  const source = glyphs(from);
  const target = glyphs(to);
  const particles = Array.from({ length: Math.max(source.length, target.length) }, (_, index) => {
    const origin = source[index % source.length];
    const destination = target[index % target.length];
    const key = index + seed * 1000;
    const across = mix(origin.x, noise(key) * (columns - 1), 0.78);
    const away = mix(origin.y, noise(key + 323) * (rows - 1), 0.84);
    return { origin, destination, scattered: { x: across, y: away }, spark: punctuation[index % punctuation.length] };
  });

  return (progress: number): Frame => {
    if (progress <= 0) return { scene: "scatter", text: from };
    const grid = emptyGrid();
    const leaving = progress < 0.48;
    const travel = leaving ? progress / 0.48 : (progress - 0.48) / 0.52;
    const eased = leaving ? 1 - (1 - travel) ** 2 : travel ** 1.7;
    for (const { origin, destination, scattered, spark } of particles) {
      const point = leaving
        ? mixPoint(origin, scattered, eased)
        : mixPoint(scattered, destination, eased);
      const symbol = progress < 0.2 ? origin.symbol : progress > 0.75 ? destination.symbol : spark;
      grid[Math.round(point.y) * columns + Math.round(point.x)] = symbol;
    }
    return { scene: "scatter", text: formatGrid(grid) };
  };
}

function withSignalBurst(scene: DrawnScene, text: string, time: number): Frame {
  const burst = signalBursts[scene].find(({ at }) => time >= at && time < at + burstDuration);
  if (!burst) return { scene, text };

  const step = Math.floor((time - burst.at) / frameInterval);
  const offset = step === 1 ? -burst.shift : burst.shift;
  const start = 2 + step * 3;
  const end = columns - 2 - step * 2;
  const lines = text.split("\n");
  const line = lines[burst.row];

  lines[burst.row] = [...line].map((symbol, x) => {
    if (x < start || x >= end) return symbol;
    const seed = x + burst.at + burst.row * 41 + step * 83;
    if (x === start || noise(seed) < 0.28) return signalInk[(x - start) % signalInk.length];
    const from = x - offset;
    return from >= start && from < end ? line[from] : " ";
  }).join("");

  const echoRow = burst.row + (burst.shift > 0 ? 1 : -1);
  lines[echoRow] = [...lines[echoRow]].map((symbol, x) => {
    if (x < start || x >= end || (x + step) % 5 !== 0) return symbol;
    return signalInk[(x + step) % signalInk.length];
  }).join("");

  return { scene, text: lines.join("\n") };
}

const firstGlobe = globe(globeAngle);
const emptyTerminal = terminal(0, true);
const fullTerminal = terminal(sourceLength, true);
const toGlobe = makeTransition(codeMark, firstGlobe, 1);
const toTerminal = makeTransition(firstGlobe, emptyTerminal, 2);
const toAccepted = makeTransition(fullTerminal, acceptedMark, 3);
const toCodeMark = makeTransition(acceptedMark, codeMark, 4);

export function heroFrameAt(elapsed: number): Frame {
  const time = elapsed % sequenceDuration;
  if (time < 1_250) return withSignalBurst("code-mark", codeMark, time);
  if (time < globeStart) return toGlobe((time - 1_250) / (globeStart - 1_250));
  if (time < globeEnd) {
    const sceneTime = time - globeStart;
    const rotation = sceneTime / (globeEnd - globeStart);
    return withSignalBurst("globe", globe(globeAngle + rotation * 2 * Math.PI), sceneTime);
  }
  if (time < typingStart) return toTerminal((time - globeEnd) / (typingStart - globeEnd));
  if (time < typingEnd) {
    const sceneTime = time - typingStart;
    const typed = Math.min(sourceLength, Math.floor(sceneTime * sourceLength / 2_100));
    const cursor = typed < sourceLength || Math.floor(sceneTime / 360) % 2 === 1;
    return withSignalBurst("typing", terminal(typed, cursor), sceneTime);
  }
  if (time < acceptedStart) return toAccepted((time - typingEnd) / (acceptedStart - typingEnd));
  if (time < acceptedEnd) return withSignalBurst("accepted", acceptedMark, time - acceptedStart);
  return toCodeMark((time - acceptedEnd) / (sequenceDuration - acceptedEnd));
}
