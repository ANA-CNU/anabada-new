import { emptyGrid, formatGrid, globeFrame, heroArt, terminalFrame, type HeroVariant } from "./hero-art";

export const sequenceDuration = 11_250;
export const frameInterval = 50;
export type HeroScene = "code-mark" | "scatter" | "globe" | "typing" | "accepted";

type Frame = { readonly scene: HeroScene; readonly text: string };
type Point = { readonly x: number; readonly y: number };
type Glyph = Point & { readonly symbol: string };
type DrawnScene = Exclude<HeroScene, "scatter">;
type SignalBurst = { readonly at: number; readonly row: number; readonly shift: number };

const punctuation = { mobile: ".:+*", desktop: ".:'/+\\-_*" };
const codeMarkEnd = 1_250;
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

export function heroSampleTime(variant: HeroVariant, elapsed: number) {
  const stillScene = elapsed < codeMarkEnd
    || (elapsed >= acceptedStart && elapsed < acceptedEnd);
  if (variant === "desktop" && !stillScene) return elapsed;
  return Math.floor(elapsed / frameInterval) * frameInterval;
}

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

function makeTransition(variant: HeroVariant, from: string, to: string, seed: number) {
  const art = heroArt[variant];
  const { columns, rows } = art;
  const sparks = punctuation[variant];
  const source = glyphs(from);
  const target = glyphs(to);
  const particles = Array.from({ length: Math.max(source.length, target.length) }, (_, index) => {
    const origin = source[index % source.length];
    const destination = target[index % target.length];
    const key = index + seed * 1000;
    const across = mix(origin.x, noise(key) * (columns - 1), 0.78);
    const away = mix(origin.y, noise(key + 323) * (rows - 1), 0.84);
    const shimmer = variant === "desktop" ? noise(key + 659) - 0.5 : 0;
    return {
      origin, destination, scattered: { x: across, y: away }, spark: sparks[index % sparks.length],
      fadeOut: 0.2 + shimmer * 0.18, fadeIn: 0.75 + shimmer * 0.2,
    };
  });

  return (progress: number): Frame => {
    if (progress <= 0) return { scene: "scatter", text: from };
    const grid = emptyGrid(art);
    const leaving = progress < 0.48;
    const travel = leaving ? progress / 0.48 : (progress - 0.48) / 0.52;
    const eased = leaving ? 1 - (1 - travel) ** 2 : travel ** 1.7;
    for (const { origin, destination, scattered, spark, fadeOut, fadeIn } of particles) {
      const start = leaving ? origin : scattered;
      const end = leaving ? scattered : destination;
      const x = Math.round(mix(start.x, end.x, eased));
      const y = Math.round(mix(start.y, end.y, eased));
      grid[y * columns + x] = progress < fadeOut ? origin.symbol : progress > fadeIn ? destination.symbol : spark;
    }
    return { scene: "scatter", text: formatGrid(art, grid) };
  };
}

function withSignalBurst(variant: HeroVariant, scene: DrawnScene, text: string, time: number): Frame {
  const burst = signalBursts[scene].find(({ at }) => time >= at && time < at + burstDuration);
  if (!burst) return { scene, text };

  const { columns, rows } = heroArt[variant];
  const row = Math.round(burst.row * (rows - 1) / (heroArt.mobile.rows - 1));
  const inset = variant === "desktop" && scene === "typing" ? 8 : 2;
  const step = Math.floor((time - burst.at) / frameInterval);
  const shift = Math.round(Math.abs(burst.shift) * columns / heroArt.mobile.columns) * Math.sign(burst.shift);
  const offset = step === 1 ? -shift : shift;
  const start = inset + step * 3;
  const end = columns - inset - step * 2;
  const lines = text.split("\n");
  const line = lines[row];

  lines[row] = [...line].map((symbol, x) => {
    if (x < start || x >= end) return symbol;
    const seed = x + burst.at + row * 41 + step * 83;
    if (x === start || noise(seed) < 0.28) return signalInk[(x - start) % signalInk.length];
    const from = x - offset;
    return from >= start && from < end ? line[from] : " ";
  }).join("");

  const echoRow = row + (shift > 0 ? 1 : -1);
  lines[echoRow] = [...lines[echoRow]].map((symbol, x) => {
    if (x < start || x >= end || (x + step) % 5 !== 0) return symbol;
    return signalInk[(x + step) % signalInk.length];
  }).join("");

  return { scene, text: lines.join("\n") };
}

export function createHeroSequence(variant: HeroVariant) {
  const { codeMark, acceptedMark, source } = heroArt[variant];
  const firstGlobe = globeFrame(variant, globeAngle);
  const emptyTerminal = terminalFrame(variant, 0, true);
  const fullTerminal = terminalFrame(variant, source.length, true);
  const toGlobe = makeTransition(variant, codeMark, firstGlobe, 1);
  const toTerminal = makeTransition(variant, firstGlobe, emptyTerminal, 2);
  const toAccepted = makeTransition(variant, fullTerminal, acceptedMark, 3);
  const toCodeMark = makeTransition(variant, acceptedMark, codeMark, 4);

  return (elapsed: number): Frame => {
    const time = elapsed % sequenceDuration;
    if (time < codeMarkEnd) return withSignalBurst(variant, "code-mark", codeMark, time);
    if (time < globeStart) return toGlobe((time - codeMarkEnd) / (globeStart - codeMarkEnd));
    if (time < globeEnd) {
      const sceneTime = time - globeStart;
      const rotation = sceneTime / (globeEnd - globeStart);
      const text = globeFrame(variant, globeAngle + rotation * 2 * Math.PI);
      return withSignalBurst(variant, "globe", text, sceneTime);
    }
    if (time < typingStart) return toTerminal((time - globeEnd) / (typingStart - globeEnd));
    if (time < typingEnd) {
      const sceneTime = time - typingStart;
      const typed = Math.min(source.length, Math.floor(sceneTime * source.length / 2_100));
      const cursor = typed < source.length || Math.floor(sceneTime / 360) % 2 === 1;
      return withSignalBurst(variant, "typing", terminalFrame(variant, typed, cursor), sceneTime);
    }
    if (time < acceptedStart) return toAccepted((time - typingEnd) / (acceptedStart - typingEnd));
    if (time < acceptedEnd) return withSignalBurst(variant, "accepted", acceptedMark, time - acceptedStart);
    return toCodeMark((time - acceptedEnd) / (sequenceDuration - acceptedEnd));
  };
}
