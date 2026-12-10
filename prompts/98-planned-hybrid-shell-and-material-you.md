# 98 — Planned: Rail + Dock shell, Material You theming (NOT BUILT)

## Goal

A new look for the whole app, chosen from the design rounds of December 2026: **Material 3 Expressive**
(shapes, springy motion, tonal colour) together with **Liquid Glass** (translucent, blurred surfaces over
the artwork's colours). The layout is a hybrid of two mockup directions:

- **Desktop:** a glass **navigation rail** on the left (Direction 3) and a **Home bento** with a floating
  glass **dock** player (Direction 1). Tapping the song in the dock stretches it into the full Now Playing
  view while the rail stays put.
- **Phone:** a Material 3 Expressive **nav bar** at the bottom with the **mini player on its own card**
  above it. The whole bottom edge of that card is a seek bar you can drag.
- **Material You theming:** one seed colour generates the whole scheme. The seed comes from the **playing
  song's cover**, the **system** (OS accent, or wallpaper on Android), or a **colour the user picks**.

Reference mockup (real YouTube Music data, interactive): [design/hybrid-mockup/index.html](design/hybrid-mockup/index.html).
Serve the folder over HTTP to see the cover colours (`python3 -m http.server -d prompts/design/hybrid-mockup`).

What must not change: borderless lyrics (the "Option A" Now Playing), colours from the artwork, and the
feature framework (everything that varies still comes from features and slots).

## Needs

03 (features, slots, actions), 05 (pages and shelves), 06 (player UI), 13 (small features), 17 (testing).
The appearance code in `apps/desktop/src/appearance/` (Material schemes from `@material/material-color-utilities`
0.4.0, 2025 spec, registered `<color>` properties that cross-fade).

## Constraints

- The redesign is built on a branch, `feat/hybrid-shell`, on top of `main` (the earlier uncommitted
  work, Android player and UI refresh, was committed first so the two never mix).
- Reads only the generic player store. Source-specific controls (like, video, Skip ad) still appear only
  for the sources that offer them.
- No new network origins. The CSP allows fonts only from `'self'`, so **Roboto Flex is bundled**
  (OFL licence), subset to Latin with the `wght` and `wdth` axes. Other scripts fall back to the system font.
- **CPU and GPU budget.** Blur, animated backgrounds and the wave cost power. All motion stops when the
  window is hidden or minimised. The app follows "Reduce motion". A new **Reduce effects** switch swaps glass
  for solid tonal surfaces. Linux (WebKitGTK) defaults to Reduce effects because `backdrop-filter` is slow
  there.
- Accessible: text on glass keeps Material contrast (a scrim under every glass surface guarantees it); the
  wave seek bar is a real slider (keyboard, screen reader value "1:23 of 4:11"); axe audits stay clean.
- Right to left: layout mirrors, the seek bar and transport stay left to right (as today).
- Existing e2e tests keep passing or are updated in the same commit, with the reason stated.

## Build

### Phase 1 — Material You theming (engine and settings)

Smallest risk, useful on its own, and the rest of the redesign builds on it.

1. **Seed sources.** `Accent` in `appearance/store.ts` gains one kind and one field:
   - `{ kind: 'art', pick?: 0 | 1 | 2 | 3 }`: which of the cover's top colours to use (default 0).
     `extractDominantColor` returns up to four scored colours (`Score.score` with `desired: 4`), retrying
     without the chroma filter for near-grey covers before falling back to the default seed.
   - `{ kind: 'system' }`: the OS colour (below). Falls back to the default seed when unavailable.
   - `sanitize` accepts both; old saved values stay valid.
2. **Style (scheme variant).** New pref `variant: 'auto' | 'expressive' | 'tonalSpot' | 'vibrant' | 'content'`.
   `auto` keeps today's behaviour (Content for artwork, Expressive otherwise). `material.ts` maps each to
   the matching `Scheme*` class. `tokens.test.ts` extends its readability check to every variant × preset
   × contrast level.
3. **System colour, native per platform**, as a `system_accent` command returning `#rrggbb` or null, and
   a `system-accent-changed` event:
   - **macOS:** `NSColor.controlAccentColor` (converted to sRGB), re-read on
     `NSSystemColorsDidChangeNotification`.
   - **Windows:** `UISettings.GetColorValue(UIColorType::Accent)`, re-read on `ColorValuesChanged`.
   - **Linux:** the XDG desktop portal setting `org.freedesktop.appearance` / `accent-color` (GNOME 47+,
     KDE). Null when the portal or setting is missing.
   - **Android 12+:** in the Kotlin plugin, `android.R.color.system_accent1_500` (the wallpaper colour that
     Material You uses). Re-read on configuration change. Null below Android 12.
   - The settings option is hidden when the command returns null, with a one-line explanation.
4. **Settings › Appearance**, rebuilt in the new style (connected segmented buttons, Pixel-style swatches
   split into primary / secondary / tertiary):
   - **Colour from:** Now playing · System · Pick.
     - Now playing: the cover and its top colours to choose from, plus the existing "Colour artist, album
       and playlist pages from their artwork" switch.
     - System: the detected colour, and where it comes from on this platform.
     - Pick: the six presets plus any colour.
   - **Style:** Auto · Expressive · Tonal spot · Vibrant · Content.
   - **Mode:** Auto · Light · Dark · Black (the existing `system | light | dark | amoled`, relabelled).
   - **Contrast:** Standard · Medium · High (unchanged).
   - A tonal palette strip (primary, secondary, tertiary, 10 tones each) previews the result live.
   - The theme presets (`themes.ts`) stay, under the same section.
5. Every window (main, mini player, lyrics overlay) follows, through the existing mirror in `localStorage`.

### Phase 2 — Design primitives (`packages/ui` and `styles.css`)

1. **Surfaces.** `glass` and `glass-strong` utilities: tinted translucent fill, `backdrop-filter` blur and
   saturation, a hairline inner highlight, and a soft shadow, built from scheme roles so light, dark and
   black all work. Under Reduce effects they become solid `surface-container` tones.
2. **Backdrop.** One `AppBackdrop` behind the shell: three or four blurred blobs from the scheme's primary,
   secondary and tertiary palettes, slowly drifting. Static under Reduce motion, paused when the window is
   hidden. It replaces the current per-pane accent gradients.
3. **Shapes.** Material 3 Expressive shapes (cookie, clover, flower, arch, sunny, gem, pill) as SVG masks,
   with a `Shape` component. Hover and press morph the corner radius with a spring.
   Item kinds keep fixed shapes: songs squircle, albums rounded square, artists circle, playlists arch.
4. **Wavy seek bar** (`WaveSlider`): a Radix slider whose range is an SVG sine wave.
   - The wave moves while playing, flattens when paused, and flattens while dragging.
   - The thumb grows while dragging, and a time bubble follows it.
   - Touch target at least 28 px tall on phones.
   - The drawing runs in one shared `requestAnimationFrame` loop that only runs while a wave is on screen and
     playing. Under Reduce motion it is a flat line.
   - It replaces both `Slider` variants used for seeking (`default` and `line`).
5. **Play button morph:** circle when paused, rounded square when playing. **Connected segmented
   buttons** (`Segmented`). **Spring easing** tokens (`--ease-spring`).
6. **Type:** Roboto Flex bundled, `--font-display` uses it with a wide `wdth` for headings; body text
   stays on the system font unless the result reads better with Roboto Flex (decide during the build, with
   screenshots).

### Phase 3 — Desktop shell (≥ 600 px)

1. **Rail** (replaces `Sidebar` at every desktop width). From top to bottom:
   - space for the macOS window buttons (the title bar is an overlay);
   - the app mark;
   - the main destinations (Home, Explore, Library, Search) with expressive pill indicators;
   - **Pinned** playlists as covers, from `SidebarPlaylists` through `sidebar.sections`, in a compact form;
   - at the bottom, `placement: 'bottom'` entries and the Settings gear.

   A menu button expands the rail into the full 248 px list (Material's "expanded navigation rail") for
   people who want all their playlists; the state is remembered. `BottomNav` keeps the "More" overflow
   logic for phones.

2. **Top bar:** back/forward and the `topBar.center` search field stay, now as glass pills floating over the
   page instead of a bar.
3. **Dock** (replaces the desktop `PlayerBar`): a floating glass pill centred under the page, about 800 px
   wide. Contents:
   - the song: cover shape, title and artist. Clicking it opens Now Playing; like appears on hover for
     YouTube songs;
   - previous, play and next;
   - the wave seek bar with the elapsed and total times;
   - lyrics and queue, which toggle the right-hand panels as the top-bar buttons do today;
   - a "⋯" menu for everything else: video, volume, the `playerBar.end` slot items, and Now Playing.

   While an ad plays, the seek area shows "Ad · Skip ad". Pages get bottom padding so the dock never hides
   the last row.

4. **Now Playing in the shell:** the `now-playing` overlay renders over the page area only (the rail
   stays visible and usable). The dock animates wider and taller (shared layout animation) and gains
   shuffle, repeat, volume, like and video. The view itself keeps its features (`nowPlaying.side` tabs:
   Lyrics, Visualizer, Song info) with the new layout:
   - the cover in a shape on the left, slowly turning while playing;
   - title, artist and "From <playlist>" under it;
   - borderless lyrics filling the right side;
   - tabs as a segmented button.

   Escape or the chevron closes it.

5. **Right panels** (queue, lyrics, EQ…) become glass cards on the right; same `panels` contribution.
6. Window size classes stay: `rail` (600 px) and `wide` (840 px). Below `wide` the dock drops the times and
   the "⋯" items move into Now Playing.

### Phase 4 — Home bento

1. The top of Home becomes a bento, built from the shelves YouTube already sends (no new requests):
   - greeting and mood chips (`ChipBar`) on one row;
   - **Quick picks**: the first song shelf as a two-column grid, with the playing song highlighted by
     live bars;
   - **Continue listening**: the `resume` feature's card (`home.top`), shown large with the playlist cover;
   - the next album shelf and the artist shelf as compact card rows.
2. Below the bento, the rest of the feed continues as today (`ShelfView`, infinite loading).
3. When a shelf kind is missing (signed out, a short feed), its tile is left out and the grid closes up. The
   mapping from YouTube shelves to tiles lives in one function, tested against the saved fixtures in
   `packages/adapter/tests/fixtures`.
4. Cards (`ItemCard`, `ItemRow`) take the item-kind shapes and spring hovers from Phase 2.

### Phase 5 — Phone (< 600 px, and Android)

1. **Nav bar:** Material 3 Expressive short nav bar (icon in a pill, label under it), glass, floating
   above the gesture area. Keeps the "More" sheet for extra destinations.
2. **Mini player card** above the nav bar, not merged with it:
   - cover shape, title and artist (tapping opens Now Playing), and play/pause;
   - the **whole bottom edge is the wave seek bar** (about 30 px of touch area), with the time bubble while
     dragging;
   - swiping the card left or right skips (with a short spring and haptic feedback on Android).
3. **Now Playing** on the phone:
   - a chevron to close and a "From <playlist>" chip at the top;
   - the cover shape, then the title and artist;
   - borderless lyrics;
   - a bottom glass card with the wave seek bar and shuffle, previous, play, next and queue.

   The nav bar and mini card slide away while it is open.

4. Safe areas: the existing `topbar-inset` and `panel-inset` handling, plus the bottom gesture inset for the
   nav bar on Android.

### Phase 6 — Finish

1. Performance pass:
   - measure CPU and GPU with the app idle, playing, and playing with Now Playing open;
   - compare against v0.13.3 on the same machine;
   - record the numbers in the release notes;
   - anything that costs a lot goes behind Reduce effects.
2. Accessibility pass (axe in light, dark, black, phone width, Now Playing, Appearance).
3. Update the specs:
   - `06-player-ui.md`: the dock, the wave, Now Playing in the shell;
   - `13-small-features.md` (or a new section): theming;
   - `91-status.md`;
   - delete this file once everything in it is built.
4. Screenshots (`e2e/screenshots.shots.ts`) for the release notes; release through release-please as a
   minor version.

### Order and size (rough)

| Phase | What                                  | Size   | Shippable alone                     |
| ----- | ------------------------------------- | ------ | ----------------------------------- |
| 0     | Commit the current work               | done   | —                                   |
| 1     | Material You engine + Appearance page | medium | built first, released with the rest |
| 2     | Glass, shapes, wave, type             | medium | partly (the wave seek bar)          |
| 3     | Desktop rail, dock, NP in the shell   | large  | yes                                 |
| 4     | Home bento                            | medium | yes                                 |
| 5     | Phone nav bar, mini card, NP          | medium | yes                                 |
| 6     | Performance, a11y, docs, release      | small  | —                                   |

Everything goes out in **one release** at the end (owner's decision), so desktop and phone never look like
two different apps.

## Acceptance

- **Unit:**
  - `sanitize` accepts the new accent kinds and the variant, and old values still load;
  - `extractDominantColor` returns up to four colours, and grey covers fall back;
  - readability holds for every variant × preset × contrast;
  - the shelf-to-bento mapping works on the saved fixtures;
  - the wave path math (progress → x, flat when paused).
- **Rust:** `system_accent` returns a valid hex or null on each desktop OS (macOS verified here; Windows
  and Linux by CI build only, **not run**).
- **e2e (mock Tauri):**
  - `responsive`: the rail on desktop, the nav bar and mini card on a phone;
  - `now-playing`: opening from the dock, the rail still usable, Escape closes;
  - **seek by dragging** the wave on desktop and on a phone: a `seek` command is sent with the right
    seconds, and the bubble shows during the drag;
  - `volume`: works from the "⋯" menu and in Now Playing;
  - `skip-ad`, `video`: still reachable;
  - `color-transition`, `page-colors`: still pass;
  - a new `theming` test:
    - each colour source changes `--color-primary`;
    - the cover pick switches colour;
    - System hides when the mock returns null;
    - the variant and mode take effect;
  - `a11y`: clean in all modes.
- Bundled font loads with the CSP unchanged (no font requests leave the app).
- Reduce motion stops the wave, the turning cover and the backdrop drift; Reduce effects removes all
  `backdrop-filter`.

## Known limits

- Android's wallpaper colours and the Windows and Linux accent readers can only be **build-checked** from
  this machine; they are not run until the owner tries them.
- Glass performance on WebKitGTK and on low-end Android devices is unknown; Reduce effects is the fallback.
- YouTube's Home shelves vary by account and region; a tile with no matching shelf is simply left out.
- Lyrics in the mockup are placeholder text; the real view uses the existing lyrics feature.

## Decisions (owner, 2026-12-10)

1. The uncommitted work on `main` was committed as it was before starting (`95ad787`, `c5093f8`, `2786582`).
2. The full sidebar stays, as an **expandable rail** (Phase 3.1).
3. Album art **is cropped** into Expressive shapes in the dock, mini player and Now Playing, as in the mockup.
   Lists and grids keep the per-kind shapes from Phase 2.3.
4. **One release** with everything; no early release of Phases 1–2.
