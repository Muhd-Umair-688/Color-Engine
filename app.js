// UI layer: holds the state, draws the page and handles events.
import {
  initial,
  tokens,
  hex,
  names,
  presets,
  types,
  harmony,
  contrast,
  suggest,
} from "./engine.js";
import { download } from "./export.js";

// Shortcut for finding an element by its id
const $ = (id) => document.getElementById(id);
// Every export format the download section offers
const formats = [
  "PDF",
  "Markdown",
  "SVG",
  "PNG",
  "JPEG",
  "CSS",
  "Tailwind v4",
  "Tailwind v3",
];
// Deep copy, so editing never mutates the engine's defaults
let s = structuredClone(initial);
// Start in the operating system's theme
let dark = matchMedia("(prefers-color-scheme: dark)").matches;

// Restore a shared palette from the URL hash; ignore broken links
try {
  if (location.hash) {
    const saved = JSON.parse(decodeURIComponent(location.hash.slice(1)));
    // Only accept well-formed colors, because these end up inside HTML
    const colors = [
      saved.seed,
      ...Object.values(saved.edits),
      ...saved.grad.flatMap((g) => Object.values(g.colors)),
    ];
    if (colors.every((c) => /^#[0-9a-f]{6}$/i.test(c))) {
      tokens(saved);
      s = saved;
    }
  }
} catch {}

// Turn a list of strings into <option> tags
const options = (list) =>
  list.map((n, i) => `<option value="${i}">${n}</option>`).join("");
// Show a short status message
const flash = (m) => ($("msg").textContent = m);
// Palette for the theme currently on screen
const current = () => tokens(s)[dark ? "dark" : "light"];

// Fill the dropdowns once
$("preset").innerHTML = options(presets);
$("format").innerHTML = options(formats);
$("fg").innerHTML = $("bg").innerHTML = options(names);

// Redraw everything from the state (one source of truth)
function render() {
  const t = tokens(s),
    p = current();
  document.documentElement.dataset.mode = dark ? "dark" : "light";
  $("seed").value = s.seed;
  $("preset").value = s.preset;
  // A pair entry is either a role name or a raw hex (after "Fix")
  const [fg, bg] = s.pair.map((x) => p[x] || x);
  $("fg").value = names.indexOf(s.pair[0]);
  $("bg").value = names.indexOf(s.pair[1]);

  // One card per color role: picker, copy button, lock toggle
  $("palette").innerHTML = names
    .map(
      (n) => `<div class="card">
    <input type="color" data-role="${n}" value="${p[n]}" aria-label="${n}" ${s.locks.includes(n) ? "disabled" : ""}>
    <b>${n}</b><button data-copy="${p[n]}">${p[n]}</button>
    <button data-lock="${n}">${s.locks.includes(n) ? "Unlock" : "Lock"}</button></div>`,
    )
    .join("");

  // Color-theory harmonies built from the seed
  $("harmony").innerHTML = harmony(s.seed)
    .map(
      (h) => `<p>${h.name}
    ${h.colors.map((c) => `<button class="chip" data-copy="${c}" style="border-color:${c}">${c}</button>`).join("")}</p>`,
    )
    .join("");

  // WCAG result with a live preview of the pair
  const c = contrast(fg, bg);
  $("contrast").innerHTML =
    `<p class="preview" style="color:${fg};background:${bg}">The quick brown fox</p>
    <p>${c.ratio.toFixed(2)}:1, score ${c.score}/10, ${c.pass ? "passes AA" : "fails AA"}</p>`;

  // Gradient cards: preview, type, angle and four color stops
  $("gradients").innerHTML = t.gradients
    .map(
      (g, i) => `<div class="card">
    <div class="preview" style="background:${g.css}"></div><b>${g.name}</b>
    <select data-grad="${i}" data-key="type">${types.map((x) => `<option ${x === g.type ? "selected" : ""}>${x}</option>`).join("")}</select>
    <input type="range" max="360" value="${g.angle}" data-grad="${i}" data-key="angle" aria-label="Angle">
    <span>${g.stops.map((v, j) => `<input type="color" value="${v}" data-grad="${i}" data-stop="${j}">`).join("")}</span>
    <button data-copy="${g.css}">Copy CSS</button></div>`,
    )
    .join("");

  // Save the state in the URL so the palette can be shared
  history.replaceState(null, "", "#" + encodeURIComponent(JSON.stringify(s)));
}

// New seed or preset; locked roles keep their current colors
function generate(seed, preset = s.preset) {
  const t = tokens(s),
    edits = {};
  for (const n of s.locks) {
    edits["L" + n] = t.light[n];
    edits["D" + n] = t.dark[n];
  }
  Object.assign(s, { seed, preset, edits });
  render();
}

// Seed form: accepts hex, rgb() or oklch()
$("seedForm").onsubmit = (e) => {
  e.preventDefault();
  const v = hex($("seed").value);
  v ? generate(v) : flash("Enter a valid hex, RGB or OKLCH color");
};
$("preset").onchange = (e) => generate(s.seed, +e.target.value);
// Random 24-bit number written as six hex digits
$("shuffle").onclick = () =>
  generate(
    "#" +
      Math.floor(Math.random() * 16777216)
        .toString(16)
        .padStart(6, "0")
        .toUpperCase(),
  );
$("theme").onclick = () => {
  dark = !dark;
  render();
};

// Contrast controls
$("fg").onchange = $("bg").onchange = () => {
  s.pair = [names[$("fg").value], names[$("bg").value]];
  render();
};
$("fix").onclick = () => {
  const p = current(),
    [a, b] = s.pair.map((x) => p[x] || x);
  s.pair = [suggest(a, b), s.pair[1]];
  render();
};

// Event delegation: one listener covers all generated buttons
document.addEventListener("click", async (e) => {
  const { copy, lock } = e.target.dataset;
  if (copy) {
    try {
      await navigator.clipboard.writeText(copy);
      flash("Copied");
    } catch {
      flash("Clipboard unavailable");
    }
  }
  if (lock) {
    // Locking also pins the color for the current session
    if (s.locks.includes(lock)) s.locks = s.locks.filter((n) => n !== lock);
    else {
      const t = tokens(s);
      s.edits["L" + lock] = t.light[lock];
      s.edits["D" + lock] = t.dark[lock];
      delete s.edits[lock];
      s.locks.push(lock);
    }
    render();
  }
});

// Same idea for generated inputs: palette pickers and gradient controls
document.addEventListener("change", (e) => {
  const { role, grad, key, stop } = e.target.dataset,
    v = e.target.value;
  if (role) s.edits[(dark ? "D" : "L") + role] = v.toUpperCase();
  else if (grad && stop) s.grad[grad].colors[stop] = v.toUpperCase();
  else if (grad) s.grad[grad][key] = key === "angle" ? +v : v;
  else return;
  render();
});

// Export the chosen formats (several formats become one ZIP)
async function save(list) {
  flash("Preparing download…");
  try {
    await download(tokens(s), list, +$("scale").value, +$("scope").value);
    flash("Download ready");
  } catch (err) {
    console.error(err);
    flash("Export failed. Try another format.");
  }
}
$("one").onclick = () => save([formats[$("format").value]]);
$("all").onclick = () => save(formats);

render();
