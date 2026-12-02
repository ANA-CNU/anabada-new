import { shadeInk, strokeInk, type StrokeInk } from "./hero-ink";

export type HeroVariant = "mobile" | "desktop";
type GridSize = { readonly columns: number; readonly rows: number };
type Point = readonly [column: number, row: number];

const mobileGrid = { columns: 40, rows: 20 };
const desktopGrid = { columns: 76, rows: 32 };

export function emptyGrid({ columns, rows }: GridSize) {
  return Array<string>(columns * rows).fill(" ");
}

export function formatGrid({ columns, rows }: GridSize, grid: readonly string[]) {
  return Array.from({ length: rows }, (_, row) =>
    grid.slice(row * columns, (row + 1) * columns).join(""),
  ).join("\n");
}

function centeredArt({ columns, rows }: GridSize, lines: readonly string[]) {
  const width = Math.max(...lines.map((line) => line.length));
  const inset = " ".repeat(Math.floor((columns - width) / 2));
  const top = Math.floor((rows - lines.length) / 2);
  return Array.from({ length: rows }, (_, row) =>
    (inset + (lines[row - top] ?? "")).padEnd(columns),
  ).join("\n");
}

const mobileCodeMark = centeredArt(mobileGrid, [
  "         ##              ######",
  "       ####             #### ####",
  "     ####              ####    ####",
  "   ####               ####       ####",
  " ####                ####          ####",
  "####                ####            ####",
  "####               ####             ####",
  "####              ####              ####",
  " ####            ####              ####",
  "   ####         ####             ####",
  "     ####      ####            ####",
  "       ####   ####           ####",
  "         ##  ####            ##",
]);

const mobileAcceptedMark = centeredArt(mobileGrid, [
  "        ######          ##########",
  "       ########       ##############",
  "      ####  ####     #####       #####",
  "     ####    ####   #####",
  "    ####      ####  ####",
  "   ####        #### ####",
  "   ################ ####",
  "   ################ ####",
  "   ####        #### ####",
  "   ####        #### #####",
  "   ####        ####  #####       #####",
  "   ####        ####   ##############",
  "   ####        ####     ##########",
]);

// A monospace cell is about 0.6 times as wide as it is tall.
// Measure the strokes in those proportions so diagonals and bends keep the same weight.
function strokedArt(paths: readonly (readonly Point[])[]) {
  const { columns, rows } = desktopGrid;
  const cellWidth = 0.6;
  const coreRadiusSquared = 0.95 ** 2;
  const edgeRadiusSquared = 2.55 ** 2;
  const segments = paths.flatMap((path) => path.slice(1).map(([column, row], index) => {
    const [startColumn, y] = path[index];
    const x = startColumn * cellWidth;
    const dx = column * cellWidth - x;
    const dy = row - y;
    const lengthSquared = dx * dx + dy * dy;
    const ink: StrokeInk = dy === 0 ? "-" : dx === 0 ? "|" : dx * dy > 0 ? "\\" : "/";
    return { x, y, dx, dy, lengthSquared, ink };
  }));

  const grid = emptyGrid(desktopGrid);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      let distanceSquared = edgeRadiusSquared;
      let direction: StrokeInk = "-";
      for (const segment of segments) {
        const x = column * cellWidth - segment.x;
        const y = row - segment.y;
        const along = (x * segment.dx + y * segment.dy) / segment.lengthSquared;
        const position = Math.min(1, Math.max(0, along));
        const gapSquared = (x - position * segment.dx) ** 2 + (y - position * segment.dy) ** 2;
        if (gapSquared >= distanceSquared) continue;
        distanceSquared = gapSquared;
        direction = segment.ink;
      }

      if (distanceSquared === edgeRadiusSquared) continue;
      const edge = Math.max(0, (distanceSquared - coreRadiusSquared) / (edgeRadiusSquared - coreRadiusSquared));
      const strength = 1 - edge * edge * (3 - 2 * edge);
      grid[row * columns + column] = strokeInk(direction, strength);
    }
  }
  return formatGrid(desktopGrid, grid);
}

const desktopCodeMark = strokedArt([
  [[25, 7], [10, 15], [25, 23]],
  [[43, 5], [32, 25]],
  [[50, 7], [65, 15], [50, 23]],
]);

const desktopAcceptedMark = strokedArt([
  [[12, 24], [23, 6], [34, 24]],
  [[16, 18], [30, 18]],
  [[63, 10], [59, 7], [53, 6], [47, 7], [42, 10], [39, 15], [42, 20], [47, 23], [53, 24], [59, 23], [63, 20]],
]);

// A low-resolution longitude/latitude atlas, with north at the top.
const land = [
  "................XX..............",
  "..XXXXXX.......XXXX..XXXXXXXX...",
  ".XXXXXXXX......XX..XXXXXXXXXXXXX",
  "..XXXXXXX........XXXXXXXXXXXXXX.",
  "...XXXXX....XX..XXXXXXXXXXXXXX..",
  "....XX.........XXXXXX..XXXXXXX..",
  ".....XX.......XXXXXX.....XXX....",
  "......XXXX.....XXXXX......XXX...",
  ".......XXXX.....XXX.........XX..",
  ".......XXX......XXX.............",
  "........XXX.....XX........XXXXX.",
  "........XX.................XXX..",
  ".........X......................",
  "................................",
  "....XX.........XXXXXX.........XX",
  "XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
];

function projectGlobe(size: GridSize, desktop: boolean) {
  const { columns, rows } = size;
  const radiusX = columns * (desktop ? 0.31 : 0.42);
  const radiusY = rows * (desktop ? 0.44 : 0.47);
  const cells = [];
  for (let row = 0; row < rows; row++) {
    const y = ((rows - 1) / 2 - row) / radiusY;
    if (Math.abs(y) > 1) continue;
    const latitude = Math.asin(y);
    const mapRow = Math.min(land.length - 1, Math.floor((0.5 - latitude / Math.PI) * land.length));
    const latitudeLine = Math.abs(Math.sin(latitude * 6)) < 0.24;
    const coast = desktop ? coastlineAt(latitude) : undefined;
    const parallelInk = Math.max(0, 1 - Math.abs(Math.sin(latitude * 6)) / 0.29) * 86;
    for (let column = 0; column < columns; column++) {
      const x = (column - (columns - 1) / 2) / radiusX;
      const distance = x * x + y * y;
      if (distance > 1) continue;

      const depth = Math.sqrt(1 - distance);
      const light = depth * 0.85 - x * 0.28 + y * 0.15;
      const lit = Math.max(0, Math.min(1, light));
      const oceanGap = light < 0.3 && (column + row) % 3 === 0;
      cells.push({
        index: row * columns + column,
        longitude: Math.atan2(x, depth),
        latitudeLine,
        atlasRow: land[mapRow],
        landInk: "+*#"[light > 0.72 ? 2 : light > 0.45 ? 1 : 0],
        oceanInk: oceanGap ? " " : ".",
        rimInk: depth < 0.33 ? (desktop ? globeRim(x, y) : ":") : undefined,
        coast,
        ambientInk: 8 + lit * 32 + parallelInk * (0.45 + lit * 0.55),
        surfaceInk: 65 + lit * 216,
        meridianInk: 46 + lit * 36,
      });
    }
  }
  return cells;
}

function coastlineAt(latitude: number) {
  const position = Math.max(0, Math.min(land.length - 1, (0.5 - latitude / Math.PI) * land.length - 0.5));
  const north = Math.floor(position);
  const south = Math.min(north + 1, land.length - 1);
  const fraction = position - north;
  return Float32Array.from(land[north], (symbol, column) =>
    (symbol === "X" ? 1 - fraction : 0) + (land[south][column] === "X" ? fraction : 0),
  );
}

function globeRim(x: number, y: number) {
  if (Math.abs(x) > 0.8) return "|";
  if (Math.abs(y) > 0.88) return "-";
  return x * y > 0 ? "\\" : "/";
}

const mobileSource = [
  "def gcd(a, b):",
  "  while b:",
  "    a, b = b, a % b",
  "  return a",
].join("\n");

const desktopSource = [
  "def gcd(a: int, b: int) -> int:",
  "    while b != 0:",
  "        a, b = b, a % b",
  "    return a",
  "",
  "print(gcd(72, 48))",
].join("\n");

function terminal(size: GridSize, source: string, typed: number, cursor: boolean, desktop: boolean) {
  const code = source.slice(0, typed).split("\n");
  if (cursor) code[code.length - 1] += "_";
  const innerWidth = size.columns - (desktop ? 16 : 2);
  const height = size.rows - (desktop ? 8 : 0);
  const border = "+" + "-".repeat(innerWidth) + "+";
  const prompt = desktop ? "  [gcd.py]" : "  > gcd.py";
  const body = [prompt, ".".repeat(innerWidth), "", "", ...code.map((line) => "  " + line)];
  if (desktop && typed === source.length) body.push("", "  $ python gcd.py", "  24");
  const lines = Array.from({ length: height }, (_, row) => {
    if (row === 0 || row === height - 1) return border;
    return "|" + (body[row - 1] ?? "").padEnd(innerWidth) + "|";
  });
  return centeredArt(size, lines);
}

export const heroArt = {
  mobile: { ...mobileGrid, codeMark: mobileCodeMark, acceptedMark: mobileAcceptedMark, source: mobileSource },
  desktop: { ...desktopGrid, codeMark: desktopCodeMark, acceptedMark: desktopAcceptedMark, source: desktopSource },
};

const globeCells = {
  mobile: projectGlobe(mobileGrid, false),
  desktop: projectGlobe(desktopGrid, true),
};

export function globeFrame(variant: HeroVariant, angle: number) {
  const art = heroArt[variant];
  const grid = emptyGrid(art);
  const turn = 2 * Math.PI;
  for (const cell of globeCells[variant]) {
    if (cell.rimInk) {
      grid[cell.index] = cell.rimInk;
      continue;
    }

    const longitude = cell.longitude + angle;
    const wrapped = longitude / turn - Math.floor(longitude / turn);
    if (cell.coast) {
      const position = wrapped * cell.coast.length + cell.coast.length - 0.5;
      const floor = Math.floor(position);
      const west = cell.coast[floor % cell.coast.length];
      const east = cell.coast[(floor + 1) % cell.coast.length];
      const coast = west + (east - west) * (position - floor);
      const meridian = Math.max(0, 1 - Math.abs(Math.sin(longitude * 4)) / 0.26) * cell.meridianInk;
      grid[cell.index] = shadeInk(cell.ambientInk + coast * cell.surfaceInk + meridian * (1 - coast * 0.65));
      continue;
    }

    const mapColumn = Math.floor(wrapped * land[0].length);
    const longitudeLine = Math.abs(Math.sin(longitude * 4)) < 0.21;
    if (cell.atlasRow[mapColumn] === "X") grid[cell.index] = cell.landInk;
    else if (cell.latitudeLine && longitudeLine) grid[cell.index] = "+";
    else if (cell.latitudeLine) grid[cell.index] = "-";
    else if (longitudeLine) grid[cell.index] = ":";
    else grid[cell.index] = cell.oceanInk;
  }
  return formatGrid(art, grid);
}

export function terminalFrame(variant: HeroVariant, typed: number, cursor: boolean) {
  const art = heroArt[variant];
  return terminal(art, art.source, typed, cursor, variant === "desktop");
}
