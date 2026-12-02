// Ink coverage per thousand pixels, sampled with the cover's 650-weight monospace stack.
// Keeping the measurements in source makes the server and browser choose identical glyphs.
const coverage = {
  " ": 0, "`": 42, ".": 53, "'": 61, "_": 72, ",": 81, ":": 105,
  "-": 121, ";": 136, "!": 143, "/": 165, "\\": 166,
  "|": 182, "+": 197, "=": 213, "*": 236, x: 274, "%": 284, o: 311,
} as const;

type Ink = keyof typeof coverage;
export type StrokeInk = "/" | "\\" | "-" | "|";

function makeRamp(glyphs: readonly Ink[]) {
  const ordered = [...glyphs].sort((a, b) => coverage[a] - coverage[b]);
  let current = 0;
  return Array.from({ length: coverage[ordered[ordered.length - 1]] + 1 }, (_, target) => {
    while (current < ordered.length - 1 && target * 2 > coverage[ordered[current]] + coverage[ordered[current + 1]]) {
      current++;
    }
    return ordered[current];
  });
}

const shadeRamp = makeRamp([" ", "`", ".", "'", ",", ":", ";", "+", "=", "*", "x", "%", "o"]);
const strokeRamps = {
  "/": makeRamp([" ", ".", ",", ":", "/"]),
  "\\": makeRamp([" ", "`", "'", ":", "\\"]),
  "-": makeRamp([" ", ".", "_", "-"]),
  "|": makeRamp([" ", ".", "'", ":", "!", "|"]),
};

export function shadeInk(brightness: number) {
  return shadeRamp[Math.min(shadeRamp.length - 1, Math.max(0, Math.round(brightness)))];
}

export function strokeInk(direction: StrokeInk, strength: number) {
  return strokeRamps[direction][Math.round(coverage[direction] * strength)];
}
