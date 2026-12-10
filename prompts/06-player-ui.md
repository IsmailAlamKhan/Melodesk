# 06 — Player UI

## Goal

The shell (rail, top bar, page, right-hand panel, floating player) and the views around the player,
identical for every source. The look is Material 3 Expressive (shapes, springy motion, tonal colour)
with glass surfaces over a backdrop of the scheme's colours.

## Needs

03, 04.

## Constraints

- Reads only the generic player store; source-specific controls (like, video, Skip ad) show only when
  the playing source offers them (`source === 'youtube'` today).
- Accessible: `axe` audits (light, dark, phone width, command palette, shortcuts, queue, Now Playing) have
  no violations (`a11y.e2e.ts`).
- **Power budget.** Blur, moving backgrounds and the wave cost frames. Motion stops when the window is
  hidden and under "Reduce motion"; **Reduce effects** (default on Linux) removes every `backdrop-filter`
  and freezes the backdrop. See `docs/performance.md` for what was measured.

## Build

- **Shell** (`app/Layout.tsx`): a grid of rail, page and right-hand panel. It sets `--shell-start` and
  `--shell-end` (where the page column begins and ends) for what floats over it, and makes the page
  `inert` while Now Playing covers it. Breakpoints: `rail` 600 px, `wide` 840 px. Below `wide` a panel
  opens full screen.
- **Rail** (`app/shell/Rail.tsx`, 600 px and up): the app mark, the core destinations, the other main
  entries, `sidebar.sections` (pinned playlists as covers), then the bottom entries and Settings. A button
  expands it into the full list with names; remembered in `localStorage` (`melodesk.rail`). The
  destinations stay put and the playlists under them scroll. On macOS it starts below the window buttons.
- **Phone** (below 600 px): `BottomNav` is a floating tab bar with a "More" sheet, and the player is
  `app/shell/MiniCard.tsx` above it: cover and title (open Now Playing; swiping them past 64 px skips,
  mirrored in right-to-left), play/pause, next, and the seek bar along the whole bottom edge. Queue and
  lyrics buttons are in the top bar.
- **Dock** (`app/shell/Dock.tsx`, the player at 600 px and up; `app/PlayerBar.tsx` picks it or the mini
  card): a floating glass pill with cover and titles, like (on hover), previous/play/next, the seek bar with
  times, lyrics and queue toggles and a "⋯" popover (volume, shuffle, repeat, dislike, video, the
  `playerBar.end` slot). While Now Playing is open it grows, puts the seek bar on its own row and adds
  shuffle, repeat, like, dislike, video and volume. It sizes itself with container queries, so an open side
  panel is accounted for. While an ad plays the seek area shows **Skip ad** (disabled until the page offers
  its button). The video button is disabled with "This song has no video" when the page says so. Shared
  controls are in `app/shell/transport.tsx`; `position` is interpolated between samples (`usePositionMs`).
- **Seek bar** (`WaveSlider` in `packages/ui`): a Radix slider whose played part is a wave. The wave is a
  CSS animation (`data-wave="moving"` while playing, `flat` when paused or dragged, flat under Reduce
  motion); the time bubble exists only while dragging; one `seek` command is sent on release.
- **Shapes** (`packages/ui/src/shapes.ts`): CSS mask styles (cookie, clover, flower, arch, sunny, gem).
  Lists and grids fix one per kind (songs squircle, albums rounded square, artists circle, playlists
  arch); the player picks one per song (`shapeFor`). Headings use the bundled Roboto Flex
  (`--font-display`), body text the system font.
- **Queue** feature: panel with drag-and-drop reorder, remove, jump; `queue-tools` (remove duplicates, save
  as playlist, sleep timer, playback speed).
- **Now Playing** (`now-playing`): covers the page, not the rail (on a phone, everything). Left: the
  cover in a shape, turning slowly while playing, and the titles. Right: borderless tabs from
  `nowPlaying.side` (Lyrics, Queue, Visualizer, Song info…); the chosen tab is remembered
  (`melodesk.nowPlayingTab`) and the dock's panel buttons pick it. On a phone the player and the tabs take
  turns, with a glass card of transport controls at the bottom. Escape, the chevron or changing page closes
  it. The backdrop is the blurred cover.
- **Lyrics** (`lyrics`): panel and Now Playing tab. Sources: the page's own lyrics, then enabled lyrics
  plugins (12), saved sidecar/embedded lyrics for local songs. Timed lines with active-line scroll,
  romanization, translation (MyMemory, asks first), timing offset, "look up another song" box, per-line
  actions (explain with the local AI, copy, copy as picture), a live "where it is looking" progress list,
  and lyrics/AI explanations **kept on this computer** (survive leaving the page and restarts).
- **Fetched ahead:** `lyrics` and `song-info` each mount an invisible `prefetch` overlay that runs the
  same query as the view once a song has played for 1.5 s (`player/useSettledSong.ts`; not during ads),
  so the tab is ready when opened. Opt-in sources stay opt-in; with translation on, lines are
  translated ahead too. Check: e2e `prefetch`.
- **Karaoke** (`karaoke`, depends on lyrics): full-screen sing-along, word fill timed by spreading each
  line over its words.
- **Mini player** (`mini-player`, scope all): always-on-top window (`?window=mini`), compact or artwork
  mode, mirrors the main window's store.
- **Stats** (`stats`): history recorded by a recorder (a play counts at 30 s or half the song), top
  songs/artists, day/hour charts, recap with streaks and comparison to the previous period.
- **Command palette** (`command-palette`, Cmd/Ctrl+K): commands from every feature plus search
  suggestions. **Keyboard** (`keyboard`): Space/arrow keys, `?` cheat sheet. **Global shortcuts**
  (native module): user-chosen, none by default. **Context menus** (`context-menu`): items, text, links,
  the player and the page.
- **Visualizer** (`visualizer`): Now Playing tab and glows/bars; real levels for local audio via the
  level-source stack, **simulated** for YouTube on macOS/Linux.
- `Img` component retries images and counts blob URLs as CORS-capable; **offline-artwork** keeps covers.

## Acceptance

- e2e: `responsive` (rail on desktop, tab bar and mini card on a phone), `phone` (swipe to skip, the
  Now Playing card), `seek` (dragging the wave in the dock and along the mini card sends one `seek`; flat
  while paused), `effects` (blur and motion, Reduce effects, Reduce motion, the bundled font),
  `now-playing`, `lyrics-cache`, `lyrics-explain`, `lyrics-progress`, `lyrics-lookup`,
  `lyrics-sources`, `prefetch`, `karaoke`, `stats`, `visualizer`, `volume`, `keyboard`, `shortcuts`, `marquee`,
  `tooltips`, `context-menu`, `a11y`, `skip-ad`, `video`.
- Volume slider moves volume; "Play next" does not start the song; "Continue listening" starts the
  correct song (all were bugs fixed once).

## Known limits

- YouTube's audio levels are not available to the app on macOS/Linux, so visuals are simulated there.
- Blur and animation cost have not been measured on WebKitGTK, WebView2 or any Android device. The
  shell was seen in the real macOS app, but with nothing playing there.
