# 99 — Planned: playback sync across devices, peer to peer (NOT BUILT)

## Goal

Two (or more) of the user's computers play **the same thing at the same time**, or hand playback from one to
the other, or one controls the other. The computers talk **directly to each other** (peer to peer), over the
local network when they share one and over the internet when they do not. The Melodesk server is used only to
introduce two computers once; no playback state goes through it.

Modes, in the order they are built:

1. **Devices**: see your other computers and what each is playing; **Play here** moves playback to this one.
2. **Control**: the player bar drives another computer (play, pause, next, seek, queue).
3. **Together**: several computers play the same track in time, one leading. Each can also play on its own
   ("individual") and rejoin later.

## Needs

04 (backends), 14 (the sync code), 15 (the server, for introductions), 08/11 (sources), 07 (ads), 09 (the
local audio engine, which can adjust speed to stay in step).

## Constraints

- Opt-in, off by default. Needs a sync code (the one settings sync already uses) so only your own computers
  can pair. No telemetry.
- Each computer plays through **its own** official player and account. Only **references** travel (YouTube
  video id, server track key, radio URL, title/artist/duration, position), never audio, never YouTube page
  data, never a YouTube `endpoint` object (the receiver builds its own from the id).
- Remote messages are a fixed list (`hello`, `state`, `play`, `pause`, `next`, `previous`, `seek`, `playRef`,
  `setQueue`, `setShuffle`, `setRepeat`, `join`, `leave`, `ping`/`pong`), validated by schema; nothing else is
  executed. A peer that fails authentication is dropped.
- Free-tier safe: the server sees one tiny request per introduction (a few per pairing), not a stream.
- Works with no server at all on one network (phase 2 below).

## How the computers connect

**Pairing and trust.** Both computers hold the same sync code. From it derive, with new labels, (a) a channel
id for introductions and (b) a key. Each side proves it knows the key with an HMAC over both fresh nonces
before anything is accepted, so a stranger who learns the channel id learns nothing and cannot join.
Messages on the connection are additionally sealed with that key (`seal/open`, AES-GCM) so a relay never sees
them. A computer can be removed by rotating the sync code (existing behaviour in 14).

**Internet and NAT.** Use **WebRTC data channels**, which already do the hard part: ICE finds a direct path
through home routers using STUN, then DTLS encrypts it. Where a direct path is impossible (about one in
five home networks: strict or carrier NAT) a **TURN relay** carries the encrypted bytes. The three pieces:

- **Signaling** (offer, answer, ICE candidates): a short-lived mailbox on the existing sync server,
  `POST/GET /v1/rendezvous/:channelId`, messages sealed with the key, expire in 2 minutes, capped at 4 KB. A
  pairing costs about ten requests; after that the server is not involved (a reconnect costs the same again).
- **STUN**: a public server (Google's `stun.l.google.com:19302` or Cloudflare's) for the address lookup. It
  sees only that a Melodesk-using IP asked, and that is stated in `docs/privacy.md`. Overridable setting.
- **TURN**: needed only for the fifth of cases with no direct path. Options, in order of preference: the user
  supplies their own TURN (settings field, works with coturn or Cloudflare Calls), or Melodesk offers a
  hosted relay later (it costs bandwidth, so it is **not** assumed to be free; audio is not relayed, only
  tiny control messages, so the bandwidth is negligible but the service still needs a home). Without TURN a
  pair behind strict NATs simply reports "can't reach this computer directly".

**Same network (no internet needed).** Phase 2: each computer announces itself with **mDNS/DNS-SD**
(`_melodesk._tcp`, Rust crate `mdns-sd`) carrying only a device id and a short hash of the channel id, and
listens on a local TLS WebSocket. The connection is authenticated by the same HMAC handshake and sealed with
the same key. This is faster, works offline, and is tried first; WebRTC is the fallback.

**Where the code lives.** WebRTC runs in the app's own web view (`RTCPeerConnection` is built in), so there
is no new native dependency for phase 1. **This must be verified first** on macOS (WKWebView) and Windows
(WebView2) that data channels and ICE work inside Tauri with our strict CSP; that is step 0 below. If a
platform's web view cannot, the fallback is the Rust `webrtc` crate or `iroh` (QUIC with hole punching and
public relays), behind the same `Transport` interface, at the cost of a larger binary.

```
Transport { connect(peer), send(msg), onMessage, onClose, rtt }   // WebRTC | LAN WebSocket | (iroh)
```

## Build

0. **Spike (half a day, decides everything else)**: open a data channel between two Melodesk windows and
   between a Mac and a Windows PC using the sync server as the mailbox; log time to connect, direct vs relayed,
   and RTT. If the web view cannot do WebRTC, decide the Rust fallback here and update this file.
1. **Server** (`apps/sync-server`): `rendezvous` mailbox endpoints (append, read after, delete, 2-minute
   expiry, size cap) behind the existing store interface, with tests. No other server work.
2. **Protocol** (`features/playback-sync/protocol.ts`, Zod): the message list above, each carrying `{v, from,
seq, sentAt}`; replay protection by per-sender monotonic `seq`. Device identity: the existing `sync:device`
   id plus an editable name (default from the OS).
3. **Transport** (`features/playback-sync/transport/`): the interface, a WebRTC implementation (signaling
   through the mailbox, reconnect with backoff, heartbeat every 5 s, peers listed with state
   connecting/direct/relayed/offline), and an in-memory transport for tests. Phase 2 adds the LAN transport.
4. **Presence**: each peer sends `state` on every change and every 5 s while playing (track ref, queue refs ≤
   20, position at `sampledAt`, play/pause, source id, device name). Nothing is sent when no peer is connected.
5. **Remote backend** `remote:<deviceId>` registered with `registerBackend`: it `handles` the transport
   commands and `send` forwards a command to that peer; its state is written into `usePlayerStore` with
   `source: 'remote:<id>'`, so the player bar, queue and shortcuts control the other computer unchanged.
   `starts` is false; "Play here" hands off instead.
6. **Handoff ("Play here")**: translate the ref locally (YouTube: `endpoint {watchEndpoint:{videoId}}` and a
   seek to `position + (now − sampledAt)`; server/radio/podcast: the same `RemoteSong`; local file: match by
   title+artist+album+duration in this library, else "this track isn't on this computer"), start it, then
   tell the other computer to pause and leave. Default policy: starting playback on a second computer pauses
   the first, with a toggle for "play on both".
7. **Clock offset** between peers over the data channel itself, NTP-style: send `ping` with local time, the
   peer answers with its receive and send times; offset = ((t1 − t0) + (t2 − t3)) / 2; keep the median of the
   five lowest-RTT samples out of 20, refresh every 30 s. A direct path on one LAN gives a few ms of error;
   internet paths give tens of ms, which is far below the other error sources.
8. **Together**: the leader (whoever pressed "Listen together", transferable) sends `state` on change and
   every 5 s. A follower computes the leader's position as `pos + (leaderNow − sampledAt)` with the clock
   offset, then decides:
   - |drift| ≤ 0.15 s: do nothing.
   - local engine (09): a playback-rate nudge of ±2 % until drift is gone (inaudible).
   - YouTube Music, which has no speed control through our bridge: seek when |drift| > 1.0 s, else leave it,
     and never seek more than once per 8 s so it cannot stutter.
   - A follower in an ad waits, then rejoins at the right place. A follower that pauses itself leaves the
     group ("individual"); a **Rejoin** button returns it. Volume, EQ and output device stay per computer.
     A computer that cannot play the track (not in the local library, region blocked) shows "can't play
     this" and keeps following the next one.
   - **Latency offset per device** (a slider in ms) so two speakers in one room can be lined up by ear, which
     is the honest answer to Bluetooth and speaker delay.
9. **UI**: a Devices button in the player bar (popover: this computer, others with state and
   direct/relayed/offline, actions Play here / Control / Listen together / Rejoin / Leave); a "Continue on
   this computer" card on Home; a Settings section (on/off, device name, STUN/TURN fields, latency offset,
   "forget all computers"); a What's new entry; strings in every locale (`pnpm i18n:check`).
10. **Docs/privacy**: `docs/privacy.md` gets a section: what is sent (track, position, device name, only to
    your own computers, sealed), when (only while peers are connected), what the server sees (that a
    pairing happened, at what time, and sizes), what STUN/TURN see (IP addresses), how to turn it off.

## Phase 4: a phone app (companion first)

Tauri 2 builds for Android and iOS from the same React code, so a phone is realistic, in two steps:

1. **Remote and companion** (low risk, build first): the phone joins the same sync code, shows the other
   computers, and controls them (mode 2) or hands playback to itself only for sources that do not need the
   YouTube web player. It reuses the protocol and WebRTC transport unchanged; the UI is a small phone layout
   (now playing, queue, devices, search through the desktop). No YouTube web view on the phone.
2. **Standalone player** (later, uncertain): local files and network sources (Subsonic, radio, podcasts)
   can play on the phone with the web audio engine. **YouTube Music on a phone is not promised**: the
   hidden-web-view approach this app relies on is desktop-only in Tauri (no extra web views on mobile), and
   phone systems suspend web audio in the background unless a native foreground service is added.

Costs to know: Android can be sideloaded as an APK from releases; iOS needs a paid Apple developer account
and TestFlight/App Store review. Mobile CI means new Android/iOS build jobs and signing secrets. A step-0
spike on a real phone decides what is possible before any commitment.

## Acceptance

- Unit: protocol parsing and replay rejection; the pairing handshake (wrong key rejected, right key
  accepted); clock offset (median, bad samples dropped); position extrapolation; the drift decision table
  (do nothing / nudge / seek / wait / rate limit); ref translation per source; routing of the remote backend.
- Server tests for the rendezvous mailbox (append, read after, size cap, expiry, no cross-channel reads).
- Integration with **two simulated devices** over the in-memory transport (two Playwright pages): presence
  appears, Play here moves the track and pauses the other, remote commands arrive, a seek on the leader moves
  the follower, an ad on the follower pauses and rejoins, a follower that pauses leaves and Rejoin returns.
- Architecture test: removing the feature (`features:removable`) leaves the app building; with the feature
  off, no socket, no timer and no server request is made (asserted).
- Honest manual checklist for the owner in `docs/playback-sync.md` (two computers, same network and
  different networks), recorded as "not verified" until done.

## Known limits

- Real audio timing, YouTube seek and buffering, ads, Bluetooth latency and real networks cannot be verified
  here. The first real test is on two of the owner's computers.
- **Accuracy**: with the local engine, within roughly 50–100 ms is realistic. With YouTube Music, where we
  can seek but not adjust speed, expect about 0.3–1 s and an occasional audible jump; it is fine for
  different rooms and **not** good enough for two speakers in the same room. Said in the UI and the docs.
- Strict NATs need a TURN relay that the user or Melodesk must provide; without it those pairs cannot connect.
- Both computers need Melodesk running and awake; a sleeping computer drops out and returns on wake.
- Two computers on one YouTube account: YouTube Music may itself pause the other when it sees a second
  session play. Whether that interferes is unknown until tested; the spike (step 0) checks it.
- Decisions the owner still needs to make: whether to offer a hosted TURN, the default when a second
  computer starts playing (recommended: pause the first), and the accuracy target (recommended: different
  rooms first, same-room only for local files).
