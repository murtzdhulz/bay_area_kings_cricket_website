---
title: Check Site Against Design
description: Compare every page of the site with its design, on desktop, tablet and phone, and list every difference before a push.
shortPrompt: Check the whole site against the designs
icon: magnifying-glass
scopes: project
requires: has-elyx-files
---

Compare every page of the built site with its design in `design/`, on desktop, tablet and phone, and report every difference. Change nothing until the user has said which side is right.

Never answer from recent edits or `git diff`. An edit that was already committed doesn't show up there, and that is how removed eyebrows once stayed on the live site. Compare the two sides themselves, every page, every time.

## 1. Find edits left in the overview files

The three `design/site-overview*.elyx` files only place the screens. An edit made there doesn't reach the page's own file in `design/screens/` or its phone version. This lists any:

```sh
grep -nvE -e '^$' -e '^(import .*|//.*|[A-Za-z0-9]+ = frame : .*[{]|  (left|top): .*|[}])$' design/site-overview.elyx design/site-overview-tablet.elyx design/site-overview-mobile.elyx
```

Report each one with its page. They are usually the user's newest edits.

## 2. Capture the site

```sh
node scripts/capture-site.mjs "$TMPDIR/compare"
```

It takes about a minute, so allow 240 seconds. It builds the site and prints the folder it wrote. Report any page it lists without a design, or design without a page. If it fails, stop and say so: never report a match you didn't check.

## 3. Compare the text on every page

Run this with `codemode`, with `dir` set to the folder from step 2. It compares how often each word appears, so it also catches a word that is still elsewhere on the page. It compares the size and color of text too, and the page's height. Hidden layers don't count.

```js
const dir = 'THE FOLDER FROM STEP 2/';
const read = async (f) => JSON.parse(await tools.read({ path: dir + f }));
const words = (s) => s.toUpperCase().match(/[\p{L}\p{N}$#@+%.:×→↗←★]+/gu) || [];
// "rgb(r g b / a)", "rgb(r, g, b)" and Chrome's "oklab(L a b / a)" as [r, g, b, a].
const rgba = (c) => {
  const n = c.match(/-?[\d.]+(?:e-?\d+)?/g).map(Number);
  if (!c.startsWith('oklab')) return [n[0], n[1], n[2], n[3] ?? 1];
  const [L, A, B, alpha = 1] = n;
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const g = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(v, 0) ** (1 / 2.4) - 0.055);
  return [g(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), g(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), g(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s), alpha];
};
const show = (p) => p.map((v) => Math.round(v * 100) / 100).join(' ');
const noPage = ['calcupMenu', 'kingsMenu', 'galleryPopup', 'scheduleFiltered', 'supportCopied', 'calcupMatchDay', 'homeMatchDay']; // the phone menus, the gallery photo popup, states after a tap and match day
const pages = await read('pages.json');
const out = [];
let texts = 0;
for (const [device, file] of [['desktop', 'design/site-overview.elyx'], ['tablet', 'design/site-overview-tablet.elyx'], ['mobile', 'design/site-overview-mobile.elyx']]) {
  // One screen at a time: a whole overview is too big to read in one call.
  const { tree } = await tools.elyx_tree({ root: { filePath: file }, depth: 0 });
  for (const c of tree.children) if (!noPage.includes(c.symbol) && !pages.some((p) => p.device === device && p.layer === c.symbol)) out.push(`${device} ${c.symbol}: no page`);
  for (const page of pages.filter((p) => p.device === device)) {
    const placed = tree.children.find((c) => c.symbol === page.layer);
    if (!placed) { out.push(`${device} ${page.layer}: no design`); continue; }
    const { tree: screen } = await tools.elyx_tree({ root: { target: placed.target }, depth: 'full' });
    const design = [];
    const walk = (l, path, opacity) => {
      if (l.hidden) return;
      opacity *= l.style?.opacity ?? 1;
      // The countdown's numbers are a sample in the design and live on the site.
      if (l.text && !(l.symbol === 'figure' && /countdown/i.test(path))) design.push({ text: l.text.content, size: l.text.font.size, color: l.style.fills[0]?.color?.value, opacity });
      (l.children || []).forEach((k) => walk(k, `${path}.${l.symbol}`, opacity));
    };
    walk(screen, '', 1);
    const site = (await read(`${page.file}.json`)).filter((t) => !t.live);
    const notes = [];
    const count = (list) => { const m = new Map(); for (const t of list) for (const w of words(t.text)) m.set(w, (m.get(w) ?? 0) + 1); return m; };
    const a = count(design), b = count(site);
    for (const w of new Set([...a.keys(), ...b.keys()])) {
      const x = (a.get(w) ?? 0) - (b.get(w) ?? 0);
      if (x) notes.push(`"${w}" ${Math.abs(x)} more on the ${x > 0 ? 'design' : 'site'}`);
    }
    const group = (list) => { const m = new Map(); for (const t of list) { const k = words(t.text).join(' '); m.set(k, [...(m.get(k) ?? []), t]); } return m; };
    const other = group(site);
    for (const [k, ds] of group(design)) {
      const ss = other.get(k);
      if (!k || ss?.length !== ds.length) continue;
      ds.forEach((t, i) => {
        texts++;
        const u = ss[i], name = `"${t.text.slice(0, 40)}"`;
        if (Math.abs(t.size - u.size) > 0.5) notes.push(`${name} size ${t.size} in design, ${u.size} on site`);
        if (!t.color) return;
        const p = rgba(t.color), q = rgba(u.color);
        p[3] *= t.opacity; q[3] *= u.opacity;
        if ([0, 1, 2].some((j) => Math.abs(p[j] - q[j]) > 4) || Math.abs(p[3] - q[3]) > 0.04) notes.push(`${name} color ${show(p)} in design, ${show(q)} on site`);
      });
    }
    const h = Math.round(screen.resolvedSize.height - page.height);
    if (Math.abs(h) > Math.max(20, page.height * 0.01)) notes.push(`design is ${Math.abs(h)}px ${h > 0 ? 'taller' : 'shorter'}`);
    if (notes.length) out.push(`${device} ${page.layer}: ${notes.join('; ')}`);
  }
}
return [`${pages.length} screens, ${texts} texts compared`, ...out].join('\n');
```

Expect 66 screens: 22 pages at three widths, counting the "Lost ball" 404 page. Redirect-only routes are not screens. Update the expected count when pages are added or removed.

## 4. Compare the pictures

Step 3 can't see photos, buttons, borders, backgrounds or spacing. For each page, read `<layer>-1440.png`, `<layer>-820.png` and `<layer>-390.png` in that folder, and render the same layer of the matching overview file with `elyx_render`, `annotations` off. Long pages shrink a lot, so for the two home pages and the Schedule also render sections on their own. The six team pages share one template: compare all six heroes and one page in full.

Text drawn slightly heavier or a few pixels off is a normal difference between a browser and the canvas. Anything you'd point out to a designer is a difference.

If the overview is open in Elyx, take an `elyx_screenshot` too. The open canvas can lag behind the saved file.

## 5. Report

List every difference by page: what the design shows, what the site shows, and which side changed last if Git tells you. Say how many screens you compared, and name anything you couldn't check. If nothing differs, say so in one sentence.

Then ask which side is right, unless the user already said the design is. Once they answer:

- Fix the code in `src/`, or the design in the page's own file in `design/screens/`. Move an edit found in step 1 into that file and clear it from the overview, so the phone version gets it too.
- Run steps 1 to 3 again. Finish only when nothing unexplained is left.

## 6. After a push

Commit and push only when the user asks. Pushing `main` deploys the site in about a minute. Then fetch each live page from https://bayareakings.anjuman-e-jamali.com/ and compare it with the same `index.html` in the `site` folder inside the capture folder, as long as that build has the pushed code. They should be identical. Say the change is live only once they are.
