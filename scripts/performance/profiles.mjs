const standard = [
  { id: "warmup", from: 5, to: 5, seconds: 20 },
  { id: "ramp_normal", from: 5, to: 15, seconds: 10 },
  { id: "normal", from: 15, to: 15, seconds: 30, check: true },
  { id: "ramp_busy", from: 15, to: 30, seconds: 10 },
  { id: "busy", from: 30, to: 30, seconds: 30, check: true },
  { id: "ramp_peak", from: 30, to: 50, seconds: 10 },
  { id: "peak", from: 50, to: 50, seconds: 90, check: true },
  { id: "ramp_down", from: 50, to: 5, seconds: 10 },
  { id: "recovery", from: 5, to: 5, seconds: 30, check: true },
];

const quick = [
  { id: "warmup", from: 2, to: 2, seconds: 5 },
  { id: "ramp_peak", from: 2, to: 5, seconds: 5 },
  { id: "peak", from: 5, to: 5, seconds: 20, check: true },
  { id: "recovery", from: 2, to: 2, seconds: 5, check: true },
];

export const limits = {
  apiP95Ms: 500, pageP95Ms: 1200, errorRate: 0.01,
  relativeRegression: 0.25, absoluteRegressionMs: 75, minimumSamples: 30,
};

export function getPhases(profile) {
  if (!["standard", "quick"].includes(profile)) throw new Error("Choose --profile standard or quick.");
  let start = 0;
  return (profile === "standard" ? standard : quick).map((phase) => {
    const entry = { ...phase, start };
    start += phase.seconds;
    return entry;
  });
}
