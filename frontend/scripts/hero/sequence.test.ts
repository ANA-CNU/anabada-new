import { expect, test } from "bun:test";
import { heroArt } from "../../src/home/hero/hero-art";
import { shadeInk, strokeInk } from "../../src/home/hero/hero-ink";
import { createHeroSequence, frameInterval, heroSampleTime, sequenceDuration } from "../../src/home/hero/hero-sequence";

const { acceptedMark, codeMark } = heroArt.mobile;
const heroFrameAt = createHeroSequence("mobile");
const desktopFrameAt = createHeroSequence("desktop");

for (const [variant, frameAt] of [["mobile", heroFrameAt], ["desktop", desktopFrameAt]] as const) {
  test(`every ${variant} frame stays in its grid and uses printable ASCII`, () => {
    const { columns, rows } = heroArt[variant];
    for (let time = 0; time < sequenceDuration; time += frameInterval) {
      const lines = frameAt(time).text.split("\n");
      expect(lines).toHaveLength(rows);
      for (const line of lines) {
        expect(line).toHaveLength(columns);
        expect(line).toMatch(/^[ -~]+$/);
      }
    }
  });
}

test("the desktop sequence uses directional strokes at its higher resolution", () => {
  expect(heroArt.desktop.columns).toBeGreaterThan(heroArt.mobile.columns);
  expect(heroArt.desktop.rows).toBeGreaterThan(heroArt.mobile.rows);
  for (const time of [0, 2_050, 8_400]) {
    const { text } = desktopFrameAt(time);
    expect(text).toContain("/");
    expect(text).toContain("\\");
    expect(text).toContain(".");
    expect(text).not.toContain("#");
  }
  expect(desktopFrameAt(7_250).text).toContain("print(gcd(72, 48))");
  expect(desktopFrameAt(sequenceDuration)).toEqual(desktopFrameAt(0));
});

test("desktop shading chooses measured glyphs and preserves the direction of dark strokes", () => {
  expect([0, 53, 105, 197, 236, 311].map(shadeInk)).toEqual([" ", ".", ":", "+", "*", "o"]);
  expect(strokeInk("/", 0)).toBe(" ");
  expect(strokeInk("/", 0.6)).toBe(":");
  expect(strokeInk("/", 1)).toBe("/");
  expect(strokeInk("\\", 1)).toBe("\\");
});

test("desktop movement and typing use fractional playback time while still scenes keep their steps", () => {
  for (const time of [1_440.75, 2_117.5, 4_757.75, 5_337.5, 7_752.5, 10_456.5]) {
    expect(heroSampleTime("desktop", time)).toBe(time);
  }
  expect(heroSampleTime("desktop", 263.5)).toBe(250);
  expect(heroSampleTime("desktop", 8_633.5)).toBe(8_600);
  expect(heroSampleTime("mobile", 2_117.5)).toBe(2_100);
});

test("the code mark glitches before its characters reform into the globe", () => {
  expect(heroFrameAt(0)).toEqual({ scene: "code-mark", text: codeMark });
  expect(heroFrameAt(850).text).not.toBe(codeMark);
  expect(heroFrameAt(1_250)).toEqual({ scene: "scatter", text: codeMark });
  expect(heroFrameAt(1_650).text).not.toBe(codeMark);
  expect(heroFrameAt(2_050).scene).toBe("globe");
  expect(heroFrameAt(2_550).text).not.toBe(heroFrameAt(2_050).text);
  expect(heroFrameAt(4_100).text).toBe(heroFrameAt(2_050).text);
});

test("the terminal types progressively, reveals AC, and loops to the original frame", () => {
  expect(heroFrameAt(5_350).text).toContain("def gcd(a, b");
  expect(heroFrameAt(5_350).text).not.toContain("return a");
  expect(heroFrameAt(7_250).text).toContain("return a");
  const accepted = heroFrameAt(8_400);
  expect(accepted.scene).toBe("accepted");
  expect(accepted.text).toBe(heroFrameAt(10_400).text);
  expect(heroFrameAt(10_850).text).not.toBe(accepted.text);
  expect(heroFrameAt(sequenceDuration)).toEqual(heroFrameAt(0));
});

test("every settled scene repeats short signal bursts between clean frames", () => {
  for (const scene of ["code-mark", "globe", "typing", "accepted"] as const) {
    const frames = Array.from({ length: sequenceDuration / frameInterval }, (_, index) => heroFrameAt(index * frameInterval))
      .filter((frame) => frame.scene === scene);
    const bursts = frames.filter((frame, index) =>
      frame.text.includes("~") && !frames[index - 1]?.text.includes("~"),
    );

    expect(bursts.length).toBeGreaterThanOrEqual(3);
    expect(frames[0].text).not.toContain("~");
    expect(frames[frames.length - 1].text).not.toContain("~");
  }
});

test("the signal shifts only two rows at a time and preserves the terminal sides", () => {
  const frames = [[heroFrameAt(250).text, codeMark], [heroFrameAt(8_650).text, acceptedMark]];
  for (const [disturbed, clean] of frames) {
    const cleanLines = clean.split("\n");
    const shiftedLines = disturbed.split("\n").filter((line, index) => line !== cleanLines[index]);
    expect(shiftedLines).toHaveLength(2);
  }
  const disruptedTerminal = heroFrameAt(5_650).text.split("\n");
  expect(disruptedTerminal.some((line) => line.includes("~"))).toBe(true);
  expect(disruptedTerminal.slice(1, -1).every((line) => line.startsWith("|") && line.endsWith("|"))).toBe(true);
});
