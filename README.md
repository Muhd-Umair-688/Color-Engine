# Color Engine
## User guide and developer reference

Color Engine turns one starting color into a set of named colors for a website or app. You can try different moods, compare text against a background, build gradients and export the results as code or design references.

A **role** describes the job a color does. A **token** gives that role a reusable name and value. For example, a card can use `var(--iro-surface)` in both themes. Changing the theme changes the value behind that name, so the card’s CSS stays the same.

## 1. Run the project locally

Unzip the archive and open a terminal in the folder containing `server.js` and `index.html`. With Node.js installed, run these commands.

```sh
node --version
node server.js
```

Open [http://localhost:3000](http://localhost:3000) in a modern browser. Keep the terminal open while working. Press **Ctrl+C** to stop the server.

The server uses built-in Node modules. There is no npm install or build step. Opening the HTML file directly can prevent browser modules from loading. The supplied server sends the correct file types.

The browser needs access to jsDelivr on first load. The import map in `index.html` loads Culori 4.0.2 for color calculations and fflate 0.8.4 for ZIP files. The exporter loads jsPDF 4.2.1 on demand for PDF downloads, including **All as ZIP**.

## 2. Build a theme in five minutes

Suppose you want a warm primary button, a readable page and a matching header gradient.

1. **Generate a starting palette.** Enter `#E65338`, choose **Bold** and click **Generate**. This is the default seed and preset. The equivalent input `rgb(230, 83, 56)` produces the same seed. Opaque OKLCH input also works. Transparent colors are rejected.
2. **Keep the brand color.** Click **Lock** on Primary, then try **Calm** or **Shuffle**. Primary stays pinned in both modes while unlocked roles regenerate. Click a swatch to edit its value in the visible mode. Click a hex button to copy it.
3. **Check the page.** Select **Text** and **Background** under Contrast. Read the preview, ratio and pass result. Switch **Light / dark** and check again. For a button, test its actual label color against **Primary**.
4. **Style the header.** Find **Multi-stop** under Gradients. Choose linear, adjust the angle and change any of the four stop colors. Click **Copy CSS** and paste the value after the CSS property `background:`.
5. **Save the result.** Choose **CSS**, **Everything** and **Download**. Copy the complete browser address too, so you can return to the editable design.

**Before regenerating**, lock any manual edits you want to keep. Changing the seed or preset clears unlocked role edits. Unlocking a role makes it editable again. It retains its current value until you edit or regenerate it.

### What the twelve roles control

| Group | Roles | Typical use |
| --- | --- | --- |
| Brand | Primary, Secondary, Accent | Main action, supporting action and highlights |
| Neutrals | Background, Surface, Border, Muted text, Text | Page, cards, outlines, captions and body copy |
| Status | Success, Warning, Error, Info | Feedback messages and indicators |

Use labels or icons alongside status colors so readers can distinguish states without relying on hue alone.

## 3. Understand the color calculations

### From seed to palette

The engine normalizes the seed to uppercase six-digit hex. It uses OKLCH to change **lightness** (how light the color looks), **chroma** (how intense it looks) and **hue** (its position on the color wheel). Each preset supplies two hue rotations, a target chroma and a secondary lightness.

| Preset | Secondary rotation | Accent rotation | Chroma | Secondary lightness |
| --- | ---: | ---: | ---: | ---: |
| Calm | −35° | +155° | 0.085 | 0.70 |
| Bold | +190° | +55° | 0.180 | 0.53 |
| Playful | +125° | +245° | 0.210 | 0.73 |
| Elegant | +165° | +30° | 0.067 | 0.45 |
| Earthy | +70° | +130° | 0.105 | 0.56 |

For **Bold**, Primary starts as the seed. Secondary rotates the seed hue by 190° and uses lightness 0.53. Accent rotates it by 55° and uses lightness 0.71. In every preset, Accent adds 0.18 to the secondary lightness, capped at 0.88.

Some combinations are outside the range an sRGB display can reproduce. The `rotate()` function keeps hue and lightness fixed and uses 18 binary-search steps to find a lower chroma that fits. This explains why an exported color may look less vivid than the preset suggests.

The five neutrals borrow a small amount of the seed hue. Their lightness values change between themes. Status colors use fixed hues of 148°, 77°, 24° and 250° respectively, with lightness 0.56 in light mode and 0.77 in dark mode.

### Harmonies and variations

**Harmonies** offer alternatives based on the seed. Clicking a suggestion copies it. Editing or locking Primary can make it differ from the seed, so the suggestions may follow a different color from the Primary card.

| Scheme | How the engine generates it |
| --- | --- |
| Complement | Rotate 180° |
| Analogous | Rotate −30° and +30° |
| Split complement | Rotate 150° and 210° |
| Triadic | Rotate 120° and 240° |
| Square | Rotate 90°, 180° and 270° |
| Monochrome | Keep the hue and set lightness to 0.3, 0.5, 0.7 and 0.9 |

**Variations** appear in palette exports. The engine mixes each role with white for tints, middle gray (#808080) for tones and black for shades. Each mix uses 20%, 40%, 60% or 80% of the added color in RGB space. For example, a 40% shade retains 60% of each original RGB channel.

A palette-only CSS export therefore contains **156 color variables per theme**. Each of 12 roles contributes one base color and 12 variations.

## 4. Interpret contrast and gradients

### Contrast

The preview shows a WCAG contrast ratio and a separate 1–10 score. The app marks a pair as passing AA for normal text when its unrounded ratio reaches **4.5:1**. The score is a custom interpolation. Use the pass label for the threshold decision, since the displayed ratio rounds to two decimals.

**Try a predictable test.** Choose the same role for both dropdowns. The ratio should be 1:1 and fail. Click **Fix text color**. The engine searches darker and lighter foregrounds in 0.001 lightness increments while keeping the background fixed. It returns the first passing color.

The fix stores a literal hex value in the comparison pair. The foreground dropdown may appear blank because its options contain role names. Select a foreground role again to resume following that role. To use the adjusted color in your design, export **Contrast** as CSS and use `--iro-foreground`. The original Text role remains unchanged. Recheck the other theme because the fixed foreground stays the same when the background changes.

### Gradients

| Starting recipe | Four stops, in order |
| --- | --- |
| Tint to shade | 60% tint, Primary, 40% shade, 80% shade |
| Analogous | Primary hue shifted by −30°, 0°, +15° and +30° |
| Complementary | Primary, two OKLab blends at 35% and 70%, complement |
| Multi-stop | Primary, Secondary, Accent, 40% shade of Primary |

Stops sit at **0%, 35%, 70% and 100%**. The color pickers replace stop colors. Positions are fixed. Linear and conic gradients use the angle, initially 120°. Radial gradients use an ellipse, so the angle slider has no visible effect.

The engine builds one gradient set from the light palette. Switching modes leaves those gradients unchanged. Manually selected stops survive seed changes. To start from clean defaults, open the base URL without the hash in a new tab.

## 5. Export and integrate

Select **Everything**, **Palette**, **Contrast** or **Gradients** to control the contents. **Download** saves the selected format. **All as ZIP** bundles all eight formats for the selected scope in `color-engine.zip`.

| Format | File | Use |
| --- | --- | --- |
| CSS | color-engine.css | Theme variables and gradient classes |
| Tailwind v4 | color-engine.theme.css | CSS variables and inline theme definitions |
| Tailwind v3 | tailwind.config.cjs | CommonJS theme extension with nested dark colors |
| Markdown | color-engine.md | Readable reference for project notes |
| SVG | color-engine.svg | Scalable design sheet |
| PNG / JPEG | color-engine.png / color-engine.jpeg | Raster sheets at 1× or 2× |
| PDF | color-engine.pdf | Multipage reference with rendered page images |

### Use the CSS in a page

Save the **Everything** CSS export beside your HTML. Load it before your own styles. This example uses the page colors, a gradient strip and the selected contrast pair.

```html
<link rel="stylesheet" href="color-engine.css">
<style>
  body { background: var(--iro-background); color: var(--iro-text); }
  .strip { height: 1rem; background: var(--gradient-multi-stop); }
  .message {
    color: var(--iro-foreground);
    background: var(--iro-pair-background);
  }
</style>
<div class="strip"></div>
<p class="message">Your changes have been saved.</p>
```

Add `data-mode="dark"` or the class `dark` to the root HTML element to activate dark variables. Remove it for the light defaults. The exported CSS supplies colors. Your website controls when the mode changes.

## 6. Follow the source code

| File | Responsibility | Where to start |
| --- | --- | --- |
| index.html | Page structure, controls and dependency URLs | Import map and element IDs |
| style.css | Layout, cards, previews and theme styling | Change the appearance of the tool here |
| app.js | Browser events, state, rendering and sharing | generate(), render(), save() |
| engine.js | Color conversions, palettes, contrast and gradients | initial, palette(), tokens() |
| export.js | Text generation, visual sheets and downloads | entries(), source(), documentPages(), download() |
| server.js | Static file delivery on port 3000 | HTTP request handler and MIME types |

### Trace one click on Generate

1. The form handler in `app.js` prevents a page reload. It calls `hex()` to validate and normalize the input.
2. `generate()` reads the previous light and dark colors for locked roles. It replaces the seed, preset and role edits while retaining the gradient settings and comparison pair.
3. `tokens(s)` calls `palette()` for both modes, builds gradient strings and returns the comparison pair. The UI and downloads both use this result.
4. `render()` updates the cards and preview, then writes the editable state into the URL fragment with `history.replaceState()`. Document-level click and change handlers continue working after cards are rebuilt.

### What a shared link preserves

The fragment contains encoded JSON for `seed`, `preset`, `edits`, `locks`, `grad` and `pair`. The visible mode starts from the viewer’s operating system preference. Download controls are separate. There is no database or account system.

A localhost link only works on another computer if that computer also serves the app at the same address. To share across devices, serve the app at a reachable URL and append the entire fragment beginning with #.

### Make a small change

To add a mood, append its name to `presets` and its matching numeric row to `palette()` in the same position. The dropdown is generated automatically. Append new entries so older links keep their original numeric preset IDs. Check both modes and export CSS to confirm the new colors.

## 7. Verification and troubleshooting

These are manual checks to run in a browser after changing the project.

| Action | Expected result |
| --- | --- |
| Enter rgb(230, 83, 56) and generate | Seed normalizes to #E65338 |
| Enter a color with 50% opacity | Validation message appears and the palette stays intact |
| Lock Secondary and shuffle | Secondary retains its prior value in each mode |
| Compare identical roles, then fix | First result is 1:1. The adjusted pair reaches at least 4.5:1 |
| Edit a gradient stop and reload the full URL | The custom stop returns |
| Export Palette as CSS | Both mode blocks include base colors and variations |
| Choose All as ZIP with Everything | The archive contains eight files |

**Only headings appear.** Check the browser console for module loading errors. Confirm that the address starts with http://localhost:3000 and that jsDelivr is reachable.

**Port 3000 is busy.** Stop the earlier server or change the number in `listen(3000)` and the printed URL in `server.js`. Restart and open the matching address.

**Copy fails.** Give the browser clipboard permission or copy the displayed hex value manually. Use localhost or HTTPS for clipboard operations.

**PDF or ZIP fails.** Try CSS alone. If CSS works, inspect the console for a failed jsPDF import or image rendering error. For large PNG or JPEG outputs, retry at 1×.

---

*Review basis: the six source files in the local color-engine-vanilla.zip matching the attachment name and size. All four JavaScript files passed node --check. The browser checks above are expected results from source review. Interactive behavior and generated downloads were not tested.*
