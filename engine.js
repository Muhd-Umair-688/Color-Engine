// Color math library
import {
  converter,
  formatHex,
  parse,
  displayable,
  interpolate,
  wcagContrast,
} from "culori";
// Converters: OKLCH (perceptual) and RGB
const lch = converter("oklch"),
  rgb = converter("rgb");
// Normalize any opaque CSS color to #RRGGBB, else empty string
export const hex = (v) => {
  const p = parse(v.trim());
  return p && (p.alpha ?? 1) === 1 ? formatHex(p).toUpperCase() : "";
};
// Shift hue, optionally override lightness and chroma
export function rotate(v, offset = 0, L, C) {
  const p = lch(v),
    q = { ...p, h: (p.h || 0) + offset, l: L ?? p.l, c: C ?? p.c };
  // Out of sRGB gamut: binary search the highest chroma that still fits
  if (!displayable(q)) {
    let a = 0,
      b = q.c;
    for (let i = 0; i < 18; i++) {
      q.c = (a + b) / 2;
      if (displayable(q)) a = q.c;
      else b = q.c;
    }
    q.c = a;
  }
  return formatHex(q).toUpperCase();
}
// One color written in several notations
export function values(v) {
  const { r, g, b } = rgb(v),
    { l, c, h } = lch(v);
  return [
    v,
    "rgb(" + [r, g, b].map((x) => Math.round(x * 255)).join(", ") + ")",
    "sRGB " + [r, g, b].map((x) => x.toFixed(3)).join(" "),
    `oklch(${l.toFixed(4)} ${c.toFixed(4)} ${(h || 0).toFixed(2)})`,
  ];
}
// Mood presets (order matches the table in palette)
export const presets = ["Calm", "Bold", "Playful", "Elegant", "Earthy"];
// The 12 color roles
export const names = [
  "Primary",
  "Secondary",
  "Accent",
  "Background",
  "Surface",
  "Border",
  "Muted text",
  "Text",
  "Success",
  "Warning",
  "Error",
  "Info",
];
// Gradient names
export const samples = [
  "Tint to shade",
  "Analogous",
  "Complementary",
  "Multi-stop",
];
// Stop positions in percent
export const positions = [0, 35, 70, 100];
// CSS gradient types
export const types = ["linear", "radial", "conic"];
// Default app state
export const initial = {
  seed: "#E65338",
  preset: 1,
  edits: {},
  locks: [],
  grad: samples.map(() => ({
    type: "linear",
    angle: 120,
    colors: {},
  })),
  pair: ["Text", "Background"],
};
// Build all 12 roles from the seed; per preset: two hue offsets, chroma, lightness
export function palette(s, dark) {
  const v = s.seed,
    [a, b, c, l] = [
      [-35, 155, 0.085, 0.7],
      [190, 55, 0.18, 0.53],
      [125, 245, 0.21, 0.73],
      [165, 30, 0.067, 0.45],
      [70, 130, 0.105, 0.56],
    ][s.preset];
  // Brand colors, then tinted neutrals, then status hues
  const colors = [
    v,
    rotate(v, a, l, c),
    rotate(v, b, Math.min(0.88, l + 0.18), c),
    ...(dark
      ? [0.19, 0.24, 0.42, 0.74, 0.96]
      : [0.98, 1, 0.84, 0.49, 0.22]
    ).map((x) => rotate(v, 0, x, 0.013)),
    ...[148, 77, 24, 250].map((h) =>
      rotate(v, h - (lch(v).h || 0), dark ? 0.77 : 0.56, 0.16),
    ),
  ];
  // Manual edits override generated colors
  return Object.fromEntries(
    names.map((n, i) => [
      n,
      s.edits[n] ?? s.edits[(dark ? "D" : "L") + n] ?? colors[i],
    ]),
  );
}
// Hue-angle schemes; values below 1 are lightness levels
export function harmony(v) {
  return Object.entries({
    Complement: [180],
    Analogous: [-30, 30],
    "Split complement": [150, 210],
    Triadic: [120, 240],
    Square: [90, 180, 270],
    Monochrome: [0.3, 0.5, 0.7, 0.9],
  }).map(([name, arr]) => ({
    name,
    colors: arr.map((x) => (x < 1 ? rotate(v, 0, x) : rotate(v, x))),
  }));
}
// Blend two colors by t in RGB or OKLab
const mix = (v, w, t, lab = false) =>
  formatHex(interpolate([v, w], lab ? "oklab" : "rgb")(t)).toUpperCase();
// Tints (+white), tones (+grey), shades (+black)
export function variations(v) {
  return ["#fff", "#808080", "#000"].flatMap((w, i) =>
    [20, 40, 60, 80].map((p) => ({
      name: ["Tint", "Tone", "Shade"][i] + " " + p + "%",
      color: mix(v, w, p / 100),
    })),
  );
}
// WCAG ratio plus a 1-10 score interpolated between thresholds
export function contrast(a, b) {
  const ratio = wcagContrast(a, b),
    points = [
      [1, 1],
      [3, 4],
      [4.5, 6],
      [7, 8],
      [12, 9],
      [21, 10],
    ];
  let i = 1;
  while (i < 5 && ratio > points[i][0]) i++;
  const [x, y] = points[i - 1],
    [u, v] = points[i];
  return {
    ratio,
    score: Math.floor(10 * (y + ((ratio - x) * (v - y)) / (u - x))) / 10,
    pass: ratio >= 4.5,
  };
}
// Nudge lightness both ways until the pair reaches 4.5:1
export function suggest(a, b) {
  const { l } = lch(a);
  if (contrast(a, b).pass) return a;
  for (let i = 1; i <= 1000; i++)
    for (const d of [-1, 1]) {
      const v = rotate(a, 0, Math.max(0, Math.min(1, l + (d * i) / 1000)));
      if (contrast(v, b).pass) return v;
    }
  return "#000000";
}
// Everything the UI and exporter need, derived from state
export function tokens(s) {
  const light = palette(s, false),
    dark = palette(s, true),
    { Primary: v, Secondary, Accent } = light,
    comp = rotate(v, 180);
  // Default stops for the four gradients; user colors override
  const gradients = [
    [mix(v, "#fff", 0.6), v, mix(v, "#000", 0.4), mix(v, "#000", 0.8)],
    [rotate(v, -30), v, rotate(v, 15), rotate(v, 30)],
    [v, mix(v, comp, 0.35, true), mix(v, comp, 0.7, true), comp],
    [v, Secondary, Accent, mix(v, "#000", 0.4)],
  ].map((arr, i) => {
    const { type, angle, colors } = s.grad[i],
      stops = arr.map((v, j) => colors[j] || v);
    const start =
      type === "radial"
        ? "ellipse"
        : (type === "conic" ? "from " : "") + angle + "deg";
    return {
      name: samples[i],
      type,
      angle,
      stops,
      css:
        type +
        "-gradient(" +
        start +
        ", " +
        stops.map((v, j) => v + " " + positions[j] + "%").join(", ") +
        ")",
    };
  });
  return { light, dark, gradients, pair: s.pair };
}
