export const columns = 40;
export const rows = 20;

export function emptyGrid() {
  return Array<string>(columns * rows).fill(" ");
}

export function formatGrid(grid: readonly string[]) {
  return Array.from({ length: rows }, (_, row) =>
    grid.slice(row * columns, (row + 1) * columns).join(""),
  ).join("\n");
}

function centeredArt(lines: readonly string[]) {
  const width = Math.max(...lines.map((line) => line.length));
  const inset = " ".repeat(Math.floor((columns - width) / 2));
  const top = Math.floor((rows - lines.length) / 2);
  return Array.from({ length: rows }, (_, row) =>
    (inset + (lines[row - top] ?? "")).padEnd(columns),
  ).join("\n");
}

export const codeMark = centeredArt([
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

export const acceptedMark = centeredArt([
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

export function globe(angle: number) {
  const grid = emptyGrid();
  const turn = 2 * Math.PI;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = (column - (columns - 1) / 2) / (columns * 0.42);
      const y = ((rows - 1) / 2 - row) / (rows * 0.47);
      const distance = x * x + y * y;
      if (distance > 1) continue;

      const depth = Math.sqrt(1 - distance);
      const longitude = Math.atan2(x, depth) + angle;
      const latitude = Math.asin(y);
      const mapRow = Math.min(land.length - 1, Math.floor((0.5 - latitude / Math.PI) * land.length));
      const mapColumn = Math.floor((((longitude / turn) % 1 + 1) % 1) * land[0].length);
      const latitudeLine = Math.abs(Math.sin(latitude * 6)) < 0.24;
      const longitudeLine = Math.abs(Math.sin(longitude * 4)) < 0.21;
      const light = depth * 0.85 - x * 0.28 + y * 0.15;

      let symbol = ".";
      if (depth < 0.33) symbol = ":";
      else if (land[mapRow][mapColumn] === "X") symbol = light > 0.72 ? "#" : light > 0.45 ? "*" : "+";
      else if (latitudeLine && longitudeLine) symbol = "+";
      else if (latitudeLine) symbol = "-";
      else if (longitudeLine) symbol = ":";
      else if (light < 0.3 && (column + row) % 3 === 0) symbol = " ";
      grid[row * columns + column] = symbol;
    }
  }
  return formatGrid(grid);
}

const sourceCode = [
  "def gcd(a, b):",
  "  while b:",
  "    a, b = b, a % b",
  "  return a",
];
export const sourceLength = sourceCode.join("\n").length;

export function terminal(typed: number, cursor: boolean) {
  const code = sourceCode.join("\n").slice(0, typed).split("\n");
  if (cursor) code[code.length - 1] += "_";
  const innerWidth = columns - 2;
  const border = "+" + "-".repeat(innerWidth) + "+";
  const body = ["  > gcd.py", ".".repeat(innerWidth), "", "", ...code.map((line) => "  " + line)];
  return Array.from({ length: rows }, (_, row) => {
    if (row === 0 || row === rows - 1) return border;
    return "|" + (body[row - 1] ?? "").padEnd(innerWidth) + "|";
  }).join("\n");
}
