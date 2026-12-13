// Engine helpers
import { names, contrast, values, variations, positions } from "./engine.js";
// ZIP creation
import { zipSync, strToU8 } from "fflate";
// Name to CSS-safe identifier
const slug = (v) => v.toLowerCase().replaceAll(" ", "-");
// Resolve the contrast pair to real colors
function pair(t, m) {
  return t.pair.map((x) => m[x] || x);
}
// Variable name and color rows for the chosen scope
function entries(t, m, scope) {
  const rows = [];
  if (!scope || scope === 1)
    for (const n of names) {
      rows.push([slug(n), m[n]]);
      for (const x of variations(m[n]))
        rows.push([slug(n + " " + x.name.slice(0, -1)), x.color]);
    }
  if (!scope || scope === 2)
    pair(t, m).forEach((v, i) =>
      rows.push([i ? "pair-background" : "foreground", v]),
    );
  return rows;
}
// Text output for CSS and Tailwind formats
export function source(t, format, scope) {
  const light = entries(t, t.light, scope),
    dark = entries(t, t.dark, scope);
  const gradients =
    !scope || scope === 3 ? t.gradients.map((g) => [slug(g.name), g.css]) : [];
  const vars = (rows, prefix) =>
    rows.map(([k, v]) => "  --" + prefix + k + ": " + v + ";").join("\n");
  const block = (sel, body) => sel + " {\n" + body + "\n}\n";
  const colors = light.length
    ? block(":root", vars(light, "iro-")) +
      block('.dark, [data-mode="dark"]', vars(dark, "iro-"))
    : "";
  const refs = light.map(([k]) => [k, "var(--iro-" + k + ")"]);
  if (format === "Tailwind v3")
    return (
      "module.exports = " +
      JSON.stringify(
        {
          theme: {
            extend: {
              colors: {
                ...Object.fromEntries(light),
                dark: Object.fromEntries(dark),
              },
              backgroundImage: Object.fromEntries(gradients),
            },
          },
        },
        null,
        2,
      )
    );
  if (format === "Tailwind v4")
    return (
      colors +
      block(
        "@theme inline",
        [vars(refs, "color-"), vars(gradients, "background-image-")].join("\n"),
      )
    );
  return (
    colors +
    (gradients.length
      ? block(":root", vars(gradients, "gradient-")) +
        gradients
          .map(
            ([k]) => ".bg-" + k + " { background: var(--gradient-" + k + "); }",
          )
          .join("\n")
      : "")
  );
}
// SVG drawing of one gradient
function gradient(g, id, y) {
  const w = 1000,
    h = 112,
    rad = (g.angle * Math.PI) / 180,
    x = Math.sin(rad),
    dy = -Math.cos(rad),
    len = Math.abs(w * x) + Math.abs(h * dy);
  const stops = g.stops
    .map(
      (c, i) => '<stop offset="' + positions[i] + '%" stop-color="' + c + '"/>',
    )
    .join("");
  if (g.type === "conic") {
    const canvas = document.createElement("canvas");
    canvas.width = w * 2;
    canvas.height = h * 2;
    const ctx = canvas.getContext("2d"),
      paint = ctx.createConicGradient(rad - Math.PI / 2, w, h);
    g.stops.forEach((v, i) => paint.addColorStop(positions[i] / 100, v));
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, w * 2, h * 2);
    return `<image x="50" y="${y}" width="${w}" height="${h}" href="${canvas.toDataURL()}"/>`;
  }
  const def =
    g.type === "linear"
      ? `<linearGradient id="g${id}" x1="${0.5 - (x * len) / (2 * w)}" y1="${0.5 - (dy * len) / (2 * h)}" x2="${0.5 + (x * len) / (2 * w)}" y2="${0.5 + (dy * len) / (2 * h)}">${stops}</linearGradient>`
      : `<radialGradient id="g${id}" r="70.710678%">${stops}</radialGradient>`;
  return `<defs>${def}</defs><rect x="50" y="${y}" width="${w}" height="${h}" fill="url(#g${id})"/>`;
}
// Wrap drawing commands in an SVG document
const svg = (body, height) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="${height}" viewBox="0 0 1100 ${height}">${body}</svg>`;
// Lay out the design document as SVG pages plus Markdown
function documentPages(t, scope) {
  const pages = [];
  let body = "",
    md = "# Color Engine color system\n";
  function text(v, x, y, size = 19, bold = false) {
    body += `<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${size}" font-weight="${bold ? 700 : 400}" fill="#193450">${v}</text>`;
  }
  function patch(c, x, y, w = 22, h = w) {
    body += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke="#ccd1d8"/>`;
  }
  function start(title) {
    body = '<rect width="1100" height="1320" fill="#fffbf2"/>';
    text("COLOR ENGINE    /    COLOR SYSTEM", 50, 64, 18, true);
    text(String(pages.length + 1).padStart(2, "0"), 1000, 64);
    text(title, 50, 142, 48, true);
    md += "\n## " + title + "\n\n";
  }
  if (scope <= 1) {
    start("Palette");
    names.slice(0, 3).forEach((n, i) => {
      const c = t.light[n],
        y = 195 + 158 * i;
      patch(c, 50, y, 134);
      text(n, 210, y + 32, 26, true);
      md += "### " + n + "\n\n";
      values(c).forEach((v, j) => {
        const x = 210 + (j % 2) * 388,
          z = y + 54 + Math.floor(j / 2) * 40;
        patch(c, x, z);
        text(v, x + 34, z + 18);
        md += "- " + v + "\n";
      });
      md += "\n";
    });
    text("Neutrals and semantics", 50, 733, 30, true);
    md += "| Token | Light | Dark |\n|---|---|---|\n";
    names.slice(3).forEach((n, i) => {
      const y = 780 + i * 55;
      text(n, 50, y, 21, true);
      [t.light, t.dark].forEach((m, j) => {
        patch(m[n], 336 + 330 * j, y - 23, 31);
        text((j ? "Dark   " : "Light   ") + m[n], 385 + j * 330, y);
      });
      md += "| " + [n, t.light[n], t.dark[n]].join(" | ") + " |\n";
    });
    pages.push(body);
    for (const [mode, m] of [
      ["Light", t.light],
      ["Dark", t.dark],
    ]) {
      start("Variations / " + mode);
      ["Tints", "Tones", "Shades"].forEach((v, i) =>
        text(v, 175 + i * 296, 210, 24, true),
      );
      md +=
        "| Token | " +
        variations(m.Primary)
          .map((v) => v.name)
          .join(" | ") +
        " |\n|" +
        "---|".repeat(13) +
        "\n";
      names.forEach((n, i) => {
        const y = 270 + i * 84;
        text(n, 50, y + 27, 18, true);
        const row = variations(m[n]);
        row.forEach((v, j) => {
          const x = 175 + j * 74;
          if (!i) text(v.name.split(" ")[1], x, 248, 16);
          patch(v.color, x, y, 70, 42);
          text(v.color, x, y + 62, 14);
        });
        md += "| " + [n, ...row.map((v) => v.color)].join(" | ") + " |\n";
      });
      pages.push(body);
    }
  }
  if (!scope || scope === 2) {
    start("Contrast metrics");
    text("Color", 50, 222, 22, true);
    text("Light / " + t.light.Background, 320, 222, 22, true);
    text("Dark / " + t.dark.Background, 695, 222, 22, true);
    md += "| Color | Light | Dark |\n|---|---|---|\n";
    [...names, "Selected pair"].forEach((n, i) => {
      const y = 292 + i * 74;
      text(n, 50, y, 21, true);
      md += "| " + n + " |";
      [t.light, t.dark].forEach((m, j) => {
        const [a, b] = m[n] ? [m[n], m.Background] : pair(t, m),
          r = contrast(a, b),
          x = 320 + 375 * j;
        const result = `${r.ratio.toFixed(2)}:1   /   ${r.score.toFixed(1)} of 10   /   ${r.pass ? "Pass" : "Fail"}`;
        patch(a, x, y - 23, 30);
        text(result, x + 42, y);
        text(a + " on " + b, x + 42, y + 22, 15);
        md += " " + a + " on " + b + " " + result + " |";
      });
      md += "\n";
    });
    text("AA for normal text requires a ratio of at least 4.5:1.", 50, 1270);
    pages.push(body);
  }
  if (!scope || scope === 3) {
    start("Gradients");
    t.gradients.forEach((g, i) => {
      const y = 214 + i * 270;
      text(g.name, 50, y, 24, true);
      body += gradient(g, i, y + 20);
      text("background: " + g.css + ";", 50, y + 173, 18);
      text(
        "Tailwind   bg-[" + g.css.replaceAll(" ", "_") + "]",
        50,
        y + 210,
        17,
      );
      md +=
        "### " +
        g.name +
        "\n\n" +
        svg(gradient(g, i, 0), 112) +
        "\n\n    background: " +
        g.css +
        ";\n    bg-[" +
        g.css.replaceAll(" ", "_") +
        "]\n\n";
    });
    pages.push(body);
  }
  return {
    pages,
    md: md + "\n## CSS\n\n```css\n" + source(t, "CSS", scope) + "\n```\n",
  };
}
// Rasterize SVG onto a canvas for PNG, JPEG and PDF
async function render(markup, height, scale) {
  const img = new Image(),
    url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
  try {
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1100 * scale;
    canvas.height = height * scale;
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}
// Build the requested files and trigger the browser download
export async function download(t, formats, scale, scope) {
  const { pages, md } = documentPages(t, scope),
    height = 1320 * pages.length;
  const markup = svg(
    pages
      .map((v, i) => `<g transform="translate(0 ${1320 * i})">${v}</g>`)
      .join(""),
    height,
  );
  const files = {};
  let canvas;
  // Generate each selected format
  for (const f of formats) {
    // PDF: one rendered image per page; jsPDF loads only when needed
    if (f === "PDF") {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ unit: "pt", format: [550, 660], compress: true });
      for (const [i, v] of pages.entries()) {
        if (i) pdf.addPage();
        const page = await render(svg(v, 1320), 1320, 1.5);
        pdf.addImage(page, "PNG", 0, 0, 550, 660);
      }
      files["color-engine.pdf"] = new Uint8Array(pdf.output("arraybuffer"));
    } else if (f === "PNG" || f === "JPEG") {
      canvas ??= await render(markup, height, scale);
      const blob = await new Promise((resolve, reject) =>
        canvas.toBlob(
          (v) => (v ? resolve(v) : reject()),
          "image/" + f.toLowerCase(),
          0.98,
        ),
      );
      files["color-engine." + f.toLowerCase()] = new Uint8Array(
        await blob.arrayBuffer(),
      );
    } else {
      const file = {
        Markdown: "color-engine.md",
        SVG: "color-engine.svg",
        CSS: "color-engine.css",
        "Tailwind v4": "color-engine.theme.css",
        "Tailwind v3": "tailwind.config.cjs",
      };
      files[file[f]] = strToU8(
        f === "Markdown" ? md : f === "SVG" ? markup : source(t, f, scope),
      );
    }
  }
  // Save one file directly, or zip several
  const a = document.createElement("a"),
    zip = formats.length > 1;
  a.download = zip ? "color-engine.zip" : Object.keys(files)[0];
  a.href = URL.createObjectURL(
    new Blob([new Uint8Array(zip ? zipSync(files) : files[a.download])], {
      type: "application/octet-stream",
    }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
