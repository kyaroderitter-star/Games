# Pauze — game module contract

Pauze is a games hub (Dutch UI): a static multi-file website (no build step) with a small online backend for login and leaderboards.
The hub shell (`index.html`, `css/app.css`, `js/core.js`, `js/app.js`) is DONE. Do not edit those files
(if you find a real bug in them, describe it in your final report instead).

Every game is ONE self-contained file `js/games/<id>.js`, loaded with a classic `<script>` tag
(no modules, no imports, no build step, no external libraries, no network, no images files —
draw with DOM/CSS/SVG/canvas). Wrap the whole file in an IIFE or block so nothing leaks to globals
except the `Pauze.register(...)` call.

All user-visible text is **Dutch** (informal "je"). Names, characters and visuals must be ORIGINAL:
do not copy the names, look, colours, icons or characters of existing commercial games
(no "Queens/Tango/Zip/Wordle/Sudoku" branding, no sun/moon Tango symbols, no Chrome T-rex).
Genre mechanics are fine.

## Registering

```js
Pauze.register({
  id: 'torens',              // [a-z0-9]+, matches file name
  name: 'Torens',
  kind: 'daily',             // 'daily' (puzzle, one per day, timed) or 'arcade'
  tagline: 'Eén toren per rij, kolom en kleurvlak.',   // ≤ 60 chars
  color: '#7b5cff',          // flat brand colour for the icon tile (white icon art must read on it)
  icon: '<svg viewBox="0 0 64 64">…</svg>',  // original inline SVG, no width/height attrs, mostly white/light shapes
  par: [60, 120, 210],       // daily only: seconds for full speed bonus at difficulty 1/2/3
  expert: false,             // daily only, optional: true adds difficulty 4 'Expert' (every Sunday's daily + practice); then par needs 4 values
  howTo: '<p>…</p><ul><li>…</li></ul>',      // static Dutch HTML: rules + controls (mouse, touch, keyboard)
  mount(el, ctx) { …; return { destroy(), reset(), hint(), undo() }; },
  // Daily puzzles SHOULD also expose pure functions for tests:
  generate(seed, difficulty) { … },   // deterministic puzzle from seed string
  solve(puzzle) { … },                // returns count of solutions (cap at 2) or solution
});
```

## Shared helpers (window.Pauze, from js/core.js)

- `Pauze.rng(seedString)` → `() => float in [0,1)` deterministic (sfc32). Same seed → same sequence in every browser.
- `Pauze.randInt(r, a, b)`, `Pauze.pick(r, arr)`, `Pauze.shuffle(r, arr)` (returns a copy).
- `Pauze.fmtTime(ms)`, `Pauze.fmtNum(n)`, `Pauze.esc(str)`, `Pauze.reducedMotion()`, `Pauze.cssVar(name)`.
- `Pauze.isModalOpen()` — true while the hub's dialog is open (arcade games must ignore keys then).

## Daily puzzles (`kind: 'daily'`)

`mount(el, ctx)` renders into `el` (an empty card ~ up to 880px wide, may be 330px on phones).
The hub draws the title bar, the timer, and buttons Uitleg / Ongedaan / Hint / Opnieuw.
`Ongedaan` and `Hint` buttons only appear if your returned object has `undo` / `hint` functions.

`ctx`:
- `mode`: `'daily' | 'archive' | 'practice'`
- `seed`: string — ALWAYS build the puzzle from `ctx.seed` + `ctx.difficulty` via `generate()`. Everyone
  in the company gets the same daily puzzle, so generation must be 100% deterministic (only use the
  seeded rng; never Math.random, Date, or iteration order of Sets of objects for generation).
- `difficulty`: 1 easy, 2 medium, 3 hard. Scale size/clues so 1 ≈ 1 min, 2 ≈ 2 min, 3 ≈ 3-5 min for a regular player.
- `date`, `number` (puzzle #, null in practice)
- `saved`: whatever you last passed to `ctx.save()` for this seed, or null. Restore the board from it.
- `done`: true if this seed was already solved: render the solved board, read-only, no celebration.
- `save(state)`: call after every move with plain JSON (small!). Shell persists it (localStorage).
- `mistake()`: optional, call when the player makes a clearly wrong move you detect (e.g. word game invalid). Costs 2 points.
- `finish()`: call exactly once when solved. The shell stops the timer, records the score, and shows a result
  dialog ~0.9 s later — so play a short solved animation (respect `Pauze.reducedMotion()`), then lock input.

Return `{ destroy, reset, hint, undo }`:
- `destroy()` — remove listeners/timers you added outside `el` (window/document listeners, RAF, intervals).
- `reset()` — clear the board to the initial puzzle (keep timer), then `ctx.save()`.
- `hint()` — reveal or highlight one useful correct step, return `true`; return `false` if nothing to hint.
- `undo()` — undo last move.

Generators: must be fast (< 400 ms on a laptop for the hardest level, measured in node), must produce a
puzzle with EXACTLY ONE solution when it is a logic puzzle (verify with your own solver during generation),
and must be varied ("super random" was the request: every day a genuinely different, interesting layout,
not the same pattern shifted). Fall back gracefully (e.g. retry with derived seeds `seed+'#'+n`) but stay deterministic.

UX expectations (like the polished daily puzzles on professional networks):
- Big, clear, satisfying board; tap/click to play, plus drag where natural; full keyboard support
  (arrow keys move a visible focus cursor, Enter/Space acts) — attach key listeners to `el` or check that
  your board is in the DOM before reacting; never break typing in other inputs.
- Live rule feedback: conflicting cells get highlighted (e.g. red stripes) as soon as a rule is broken.
- Auto-detect completion, no "check" button needed.
- Works at 330px wide (touch, no hover dependency) and up to ~880px. Square cells sized with CSS
  (e.g. `min(…, 9vw)`), no horizontal scroll.
- Light and dark theme: use the CSS variables `--card`, `--card2`, `--ink`, `--muted`, `--line`, `--good`,
  `--bad`, `--sun`, `--hot`, and the game colour is available as `--g` on an ancestor. Region colours in
  puzzles must be distinguishable in both themes and for colour-blind players where possible (add patterns
  or borders).
- Inject your CSS once via a `<style data-game="<id>">` element appended to `document.head` (check if present
  first). Prefix every selector with a unique class (e.g. `.pz-torens`) so nothing leaks.
- Escape any dynamic text you put in innerHTML.

## Arcade games (`kind: 'arcade'`)

`mount(el, ctx)`: `el` is an empty card with no padding, full column width (330–880px). Create a `<canvas>`
sized to the width of `el` with a fixed aspect ratio (e.g. 16:9 on desktop, taller like 4:5 when narrow),
scaled by `devicePixelRatio`, resized with a named `ResizeObserver`.

`ctx`:
- `ctx.best` (getter) — player's personal best.
- `ctx.officeBest()` — highest score of anyone in the company (number, 0 if none).
- `ctx.finish({score})` — call once at every game over with an integer score. Returns `{best, record, weekBest}`.

Expectations:
- States: ready screen ("Tik of druk op spatie om te starten"), playing, paused (auto-pause on
  `visibilitychange` hidden and on blur), game over screen with score, best, "Nieuw record!" when
  `record`, and "Opnieuw" (tap/space/enter).
- Controls: keyboard AND touch/mouse. Only react to keys while the canvas is in the DOM and
  `!Pauze.isModalOpen()`; `preventDefault()` on handled keys (space/arrows) so the page does not scroll.
- Fixed-timestep or delta-time physics (consistent speed at 60/120/144 Hz). Difficulty ramps up over time.
  Use a fresh unseeded randomness (Math.random is fine for arcade).
- Characterful ORIGINAL sprites drawn with canvas paths (office theme: coffee cups, paper planes, staplers,
  sticky notes, cables, e-mails…), a nice backdrop with parallax/details, small particles, screen shake
  on death (skip under reduced motion). Draw the HUD (score, best) on the canvas.
- Colours readable in light and dark theme (you may draw your own background in the canvas).
- `destroy()` must cancel RAF, remove all window/document listeners and disconnect observers.
- No audio needed (if you add any, only start it from a user gesture and keep it very quiet with a mute toggle).

## Testing

You can open `file:///home/user/pauze/index.html#spel-<id>` with Playwright (Chromium is pre-installed;
`require('playwright')` works; `chromium.launch()` needs no options). Without a backend configured the hub
runs in local mode (no leaderboard data) — that is expected. Other games' files may be missing (404s are fine).
`window.Pauze.byId['<id>']` gives your module for unit tests in the page, and you can `require`-load the file
in node by stubbing `global.window = { Pauze: { register(g){…} } }` plus loading `js/core.js` first.
Put test scripts in `tests/` (they are not published). Check the browser console for errors.
