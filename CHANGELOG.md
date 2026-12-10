# Changelog

## [0.14.1](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.14.0...melodesk-v0.14.1) (2026-12-10)


### Bug Fixes

* have lyrics and song info ready when you open them ([bf40f2e](https://github.com/IsmailAlamKhan/Melodesk/commit/bf40f2ec75afd4f54d03baa57264c1cd32bd543d))
* have lyrics and song info ready when you open them (0.14.1) ([cc51fbc](https://github.com/IsmailAlamKhan/Melodesk/commit/cc51fbc0eabe2f605489dff017101744e6835b7d))

## [0.14.0](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.13.3...melodesk-v0.14.0) (2026-12-10)


### Features

* a bento at the top of Home, and a cover shape for each kind of thing ([49e85fd](https://github.com/IsmailAlamKhan/Melodesk/commit/49e85fdd166545a9a4717af210bcc62523b67507))
* a new shell (rail and floating dock), Material You colours and a new Now Playing ([e9f980b](https://github.com/IsmailAlamKhan/Melodesk/commit/e9f980b23dd17e8f76b8a13b1a9fae8d05f32d37))
* Android work in progress, with a native YouTube Music player; not part of the releases yet ([95ad787](https://github.com/IsmailAlamKhan/Melodesk/commit/95ad7878ce56706bfb6ccdffed8a7f878bacea32))
* Expressive shapes, a wavy seek bar, glass surfaces and Roboto Flex headings ([0df7767](https://github.com/IsmailAlamKhan/Melodesk/commit/0df7767d9e2fde864ed54094e7dc394ed2051f72))
* Material You colour sources, scheme styles and a system accent ([9c6cfd1](https://github.com/IsmailAlamKhan/Melodesk/commit/9c6cfd1f241f2e2aa1a31ca11986caac924f30f8))
* swipe the mini player to skip ([26f29a2](https://github.com/IsmailAlamKhan/Melodesk/commit/26f29a2a1e1dbcad53e5de941c1e856fb460d543))
* the Rail + Dock shell, with Now Playing inside it ([cfb4736](https://github.com/IsmailAlamKhan/Melodesk/commit/cfb47366581790a03c922bbb406ebada7f32aded))
* UI refresh across the shell, Now Playing, lyrics and cards ([c5093f8](https://github.com/IsmailAlamKhan/Melodesk/commit/c5093f8fd014a9f9dddd86b42960bd2fe8200167))
* what's new for 0.14.0 ([8d6fb08](https://github.com/IsmailAlamKhan/Melodesk/commit/8d6fb08368418527bd93355d255e11348e3b1ceb))


### Bug Fixes

* change colours at once under Reduce motion in WebKit ([5738b5a](https://github.com/IsmailAlamKhan/Melodesk/commit/5738b5aab879f56f4476dd78dd589d66737d98bb))
* keep karaoke from sliding sideways over its blurred cover ([a5f3eab](https://github.com/IsmailAlamKhan/Melodesk/commit/a5f3eab09b7c402c8c57967036b893dce70dd927))
* keep the rail below the macOS window buttons ([9541382](https://github.com/IsmailAlamKhan/Melodesk/commit/9541382d289c48f8f337fb80b81ef619e40b440f))
* keep the rail's destinations in view, no blur under Reduce effects, and checks for both ([386e65a](https://github.com/IsmailAlamKhan/Melodesk/commit/386e65a955f90ec69341069c491b699e5a947e03))

### Notes

* Android is not released: this version has macOS and Windows installers only.
* CPU use while playing is about what it was. Measured in headless Chromium on a Mac, as a share of one core: Home 32% before and 33–34% now, Now Playing 41% before and 41–47% now (36% with "Reduce effects"). Windows was not measured.
* Not yet tried: playing music in the installed app with the new interface, the system accent colour in a running app, and the new interface on Windows.

## [0.13.3](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.13.2...melodesk-v0.13.3) (2026-10-27)


### Bug Fixes

* video and Skip ad, checked against the real YouTube Music page ([accc050](https://github.com/IsmailAlamKhan/Melodesk/commit/accc05003159a0bfea976c2b00cc09e077750d86))

## [0.13.2](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.13.1...melodesk-v0.13.2) (2026-10-26)


### Bug Fixes

* **sync:** fall back to the server's other name when the main one cannot be reached, and say what sync is now ([46a0d4f](https://github.com/IsmailAlamKhan/Melodesk/commit/46a0d4f64971bb1faeea890241822fc6139106f3))
* **sync:** use only melodesk.ismailalam.com, no second address ([424cd8c](https://github.com/IsmailAlamKhan/Melodesk/commit/424cd8cc0fbc17cf62d34dfb1ac56906a1abc95d))

## [0.13.1](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.13.0...melodesk-v0.13.1) (2026-10-26)


### Bug Fixes

* **sync:** the Melodesk server is built in, so nobody types an address ([ece3be7](https://github.com/IsmailAlamKhan/Melodesk/commit/ece3be7d8d63f0a495225a8662baa4610704b0c0))

## [0.13.0](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.12.0...melodesk-v0.13.0) (2026-10-26)


### Features

* Melodesk sync server (Vercel) with end-to-end encrypted sync of the full configuration ([cc2249d](https://github.com/IsmailAlamKhan/Melodesk/commit/cc2249d853b8586c6dc9c8772c5b1e7cca255ba8))


### Reverts

* remove the paste-a-git-address sync option ([985c602](https://github.com/IsmailAlamKhan/Melodesk/commit/985c602df8346351e0e9a5a0159c97b3e423200c))

## [0.12.0](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.11.0...melodesk-v0.12.0) (2026-10-26)


### Features

* sync through a git repository by pasting its SSH or HTTPS address ([16fad9e](https://github.com/IsmailAlamKhan/Melodesk/commit/16fad9edb2132839c31c7ccb5a3548f6094fda57))


### Bug Fixes

* lint (a hook-looking name, an interface) ([988d3f9](https://github.com/IsmailAlamKhan/Melodesk/commit/988d3f94acb91231f47a178b1c2bbd2b90295d6c))

## [0.11.0](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.10.0...melodesk-v0.11.0) (2026-10-26)


### Features

* one-click settings sync through iCloud Drive, OneDrive, Dropbox or Google Drive, and sign in with GitHub ([7ef582a](https://github.com/IsmailAlamKhan/Melodesk/commit/7ef582a4849978e3da931f9c04bab471f87d3222))

## [0.10.0](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.9.0...melodesk-v0.10.0) (2026-10-26)


### Features

* skip ad button, settings sync through a git repository, and plugin settings sync ([3d39a6c](https://github.com/IsmailAlamKhan/Melodesk/commit/3d39a6c3138d14366f54e25c52c68e9b27357475))
* YouTube Music can be switched off; What's new reaches people who used the app before it existed ([48df201](https://github.com/IsmailAlamKhan/Melodesk/commit/48df201a5608fc62a9356703ba1a697b618654bf))


### Bug Fixes

* git sync merges and commits without a git identity set up ([0c1313d](https://github.com/IsmailAlamKhan/Melodesk/commit/0c1313d45d5cd8583f32068a7b4305891560b25b))

## [0.9.0](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.8.0...melodesk-v0.9.0) (2026-10-26)


### Features

* sync settings between computers through a folder the user picks ([e12ad8e](https://github.com/IsmailAlamKhan/Melodesk/commit/e12ad8ed6c3b0bd83559b2f6fb77d82dc872790a))

## [0.8.0](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.7.0...melodesk-v0.8.0) (2026-10-26)


### Features

* a What's new window, shown once after an update and from the View menu or command palette ([22c65c5](https://github.com/IsmailAlamKhan/Melodesk/commit/22c65c500261dcfcddab3ccfbdae4d70e4969b52))

## [0.7.0](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.6.0...melodesk-v0.7.0) (2026-10-26)


### Features

* song info and new-release radar (MusicBrainz), AI-described smart playlists, floating lyrics window ([b01528a](https://github.com/IsmailAlamKhan/Melodesk/commit/b01528a8085d909788c3185052fddaa8ad9a9663))


### Bug Fixes

* follow opt-in sources without effects, and open now playing with artwork in the new e2e tests ([96c3e17](https://github.com/IsmailAlamKhan/Melodesk/commit/96c3e17815e79eb8c88f4f7a6fcd24e72a248a42))

## [0.6.0](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.5.0...melodesk-v0.6.0) (2026-10-25)


### Features

* music server (Subsonic/Navidrome), podcasts and internet radio in the local player ([ac8dc15](https://github.com/IsmailAlamKhan/Melodesk/commit/ac8dc15d31dc3a691a660e5cfbd70dbb485c2932))

## [0.5.0](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.4.0...melodesk-v0.5.0) (2026-10-25)


### Features

* import and export playlists, back up and restore, smart local playlists, and a local control API ([7385416](https://github.com/IsmailAlamKhan/Melodesk/commit/7385416b9aed3d332dbe14814368c287511a99bb))

## [0.4.0](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.3.0...melodesk-v0.4.0) (2026-10-25)


### Features

* equalizer, even volume, crossfade, gapless and real visuals for local music, plus a tag editor ([646eafe](https://github.com/IsmailAlamKhan/Melodesk/commit/646eafe96df4b8eddb84a2e67e390d94d0431026))


### Bug Fixes

* sound presets pass the contrast check; the local engine does not wait on a stuck audio context; steadier e2e ([56dedc9](https://github.com/IsmailAlamKhan/Melodesk/commit/56dedc955eab7fdc350e2376c1b001e37c677309))

## [0.3.0](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.2.0...melodesk-v0.3.0) (2026-10-25)


### Features

* local music, played in the same player as YouTube Music ([986f875](https://github.com/IsmailAlamKhan/Melodesk/commit/986f87544301803539fc998f738a79844e8383a5))

## [0.2.0](https://github.com/IsmailAlamKhan/Melodesk/compare/melodesk-v0.1.0...melodesk-v0.2.0) (2026-10-25)


### Features

* a better narrow-window layout ([48ebfa9](https://github.com/IsmailAlamKhan/Melodesk/commit/48ebfa9b4df3071bb3a01f373b756ae9f4df6756))
* a modern Now Playing ([5de1587](https://github.com/IsmailAlamKhan/Melodesk/commit/5de1587ecc67f89beb0774b74cc43c76a9c48b2d))
* accessibility audit in the tests, and the fixes it found ([feca65d](https://github.com/IsmailAlamKhan/Melodesk/commit/feca65d841959fe74218d40ecc5ad8d6e573c075))
* an offline banner ([66e2665](https://github.com/IsmailAlamKhan/Melodesk/commit/66e2665c7d5a963e30fda26583b9f354073b27bd))
* artist, album and playlist pages take the colours of their artwork ([8f2cd72](https://github.com/IsmailAlamKhan/Melodesk/commit/8f2cd72d91b62229f0dc9294161f31e96f4db73e))
* audio engine (EQ and leveling) gated off on WebKit, with findings documented ([f10d79b](https://github.com/IsmailAlamKhan/Melodesk/commit/f10d79b1e55c900e1b1b748f1be15ca10fe6c005))
* beats on every play button; long titles fade, show a tooltip and slide on hover ([75de816](https://github.com/IsmailAlamKhan/Melodesk/commit/75de81616765337d66537c9069ec28139f249f8d))
* continue listening, getting-started tips, and listening highlights ([21b417b](https://github.com/IsmailAlamKhan/Melodesk/commit/21b417b6e60e420bf196118e4c76ab2b4a67642c))
* core of the feature system ([1b7f38f](https://github.com/IsmailAlamKhan/Melodesk/commit/1b7f38f6572abad0f29b2b70aea53d48e30a0a5b))
* Features manager, settings sections from features, boundary tests ([f83e600](https://github.com/IsmailAlamKhan/Melodesk/commit/f83e600dead2073f0b5f3764ab4b58e0d7df3fed))
* find lyrics for covers and unusual titles ([0e51d9d](https://github.com/IsmailAlamKhan/Melodesk/commit/0e51d9de3fe4ae6deaf168d4bb324b19fd54bbf5))
* found lyrics are kept for a day ([dfcd2c0](https://github.com/IsmailAlamKhan/Melodesk/commit/dfcd2c02ca54dbe356125a82dd598ce585045c4c))
* karaoke mode with word-by-word sing-along lyrics ([7b16120](https://github.com/IsmailAlamKhan/Melodesk/commit/7b16120ca83b772e2431d7b42f75ec53a5e86862))
* keep cover art for offline use ([dbe4e16](https://github.com/IsmailAlamKhan/Melodesk/commit/dbe4e16bf79cb88aea149d4c4d4a2ab1147119fe))
* keyboard shortcuts inside the app, with a cheat sheet on ? ([2d37365](https://github.com/IsmailAlamKhan/Melodesk/commit/2d37365259bac3e9c2a9bc10ac4dd2abc4a4c3a8))
* local listening stats and command palette ([61e29f2](https://github.com/IsmailAlamKhan/Melodesk/commit/61e29f2543960d14e2f86cd447e7ed934eedfb04))
* lyrics romanization, translation, and sync controls ([3aa1b95](https://github.com/IsmailAlamKhan/Melodesk/commit/3aa1b9561f622be68d8538c7e9357d3180b52bd3))
* Material 3 Expressive design ([6b7e56b](https://github.com/IsmailAlamKhan/Melodesk/commit/6b7e56b4a61e704b1685bad17a52f496a1d8b3cc))
* mini player window and full-screen Now Playing view ([a0ff845](https://github.com/IsmailAlamKhan/Melodesk/commit/a0ff845ba7595a92d5181ae8f25cec9e3ef6be0c))
* monthly and yearly recaps that compare with the period before ([250fac3](https://github.com/IsmailAlamKhan/Melodesk/commit/250fac36a5c1e98f6b619cdcfacc78519a3581b6))
* more of the accent colour across the UI ([b85fb3a](https://github.com/IsmailAlamKhan/Melodesk/commit/b85fb3ab2a395ccd60a2783c8f546da2ad0330d4))
* music visuals that move with playback ([ba29d98](https://github.com/IsmailAlamKhan/Melodesk/commit/ba29d9828f76a4fec98faae22c1d0c4bbee130fc))
* NetEase and lyrics.ovh as lyrics sources ([cce4929](https://github.com/IsmailAlamKhan/Melodesk/commit/cce4929c19ed03a45af066cdf9e98fbf7dcae002))
* Now Playing uses the whole window ([58a3045](https://github.com/IsmailAlamKhan/Melodesk/commit/58a304553d5ed75c252380699dc68f731c16a8cd))
* optional native modules ([e7cb138](https://github.com/IsmailAlamKhan/Melodesk/commit/e7cb138fee0e4d0a54389b53fb4a5a9477b6eea3))
* Phase 1 data layer, adapter parsers, and personalized UI ([76597f7](https://github.com/IsmailAlamKhan/Melodesk/commit/76597f7cea89961e865a21cd3f0a01095e530d9b))
* Phase 2 native desktop integration ([98e6b95](https://github.com/IsmailAlamKhan/Melodesk/commit/98e6b95febf035d01629d7b5e51b39f8029e897f))
* playlist editing dialogs, editable track lists, and lyrics panel ([d1d7aea](https://github.com/IsmailAlamKhan/Melodesk/commit/d1d7aea20de8f250b77d9f7602452ef30900918f))
* plugin SDK, host, and first-party integrations ([589fc46](https://github.com/IsmailAlamKhan/Melodesk/commit/589fc460467abdcf29e91a39455585968eed949b))
* ready-made themes and shareable theme codes ([4ee1eae](https://github.com/IsmailAlamKhan/Melodesk/commit/4ee1eae0c3ca6fdcdb31095861485c3005037a80))
* recent searches ([3994a3f](https://github.com/IsmailAlamKhan/Melodesk/commit/3994a3f7543b651870693bfd30795411f946267e))
* responsive layout for narrow windows ([1c5c7e7](https://github.com/IsmailAlamKhan/Melodesk/commit/1c5c7e71008ea524b29024de94223a5b07e9273a))
* right-click menus everywhere, with one look ([7e2d7ea](https://github.com/IsmailAlamKhan/Melodesk/commit/7e2d7eac635863f4359bf4b8b4541165ea53e00b))
* scaffold Melodesk monorepo and prove the player-bridge architecture ([c2f6774](https://github.com/IsmailAlamKhan/Melodesk/commit/c2f6774328366f65fc055e23384653317ee50983))
* Settings as pages, with Plugins on their own page in groups ([affa76e](https://github.com/IsmailAlamKhan/Melodesk/commit/affa76e6cd44780eaadca5c36201c7d824bcba04))
* sleep timer fades out; a crashing page no longer blanks the window ([c4c3b27](https://github.com/IsmailAlamKhan/Melodesk/commit/c4c3b27ac45a0665195de9c238ba2ab146772c44))
* smart queue tools and playlist power tools ([24d0bce](https://github.com/IsmailAlamKhan/Melodesk/commit/24d0bce4cd00c277d042827a1017cbdbdb424d06))
* tab bar, rail and sidebar by window width ([8b9b8ca](https://github.com/IsmailAlamKhan/Melodesk/commit/8b9b8ca30a8ba25957eb7f454496b3a4f3473f3e))
* the player can be reloaded from the app ([3314a93](https://github.com/IsmailAlamKhan/Melodesk/commit/3314a9329148752842507cbf2db5c0dcd3be5b54))
* themes, accent colors, density, right-to-left layout, i18n core ([307b2b8](https://github.com/IsmailAlamKhan/Melodesk/commit/307b2b87c56561e690ca24329eb249c827a3cb62))
* tooltips on every control ([391af4d](https://github.com/IsmailAlamKhan/Melodesk/commit/391af4d29f129e95a36ef17ed1549b96a64ac977))
* translation framework with English strings, native menu labels, and tooling ([2dee977](https://github.com/IsmailAlamKhan/Melodesk/commit/2dee977458683af55d4070a1ca38ffb879f2daab))
* video fills the player window ([8261cb9](https://github.com/IsmailAlamKhan/Melodesk/commit/8261cb978ea2137420f81132cc0441311bce3046))


### Bug Fixes

* allow www.gstatic.com artwork in the content security policy ([cee83ca](https://github.com/IsmailAlamKhan/Melodesk/commit/cee83ca92cc935fff8f2f23136f85473edaa286d))
* answer YouTube's 'Continue watching?' so playback is not paused mid-session ([d89ef45](https://github.com/IsmailAlamKhan/Melodesk/commit/d89ef452e36242f316217d202cea9c2e66ed2e2d))
* artist results open the artist; the playing artist links to its page ([3bd92d6](https://github.com/IsmailAlamKhan/Melodesk/commit/3bd92d6f1405b553996b05e87a93902afe2a08d3))
* covers from hosts without CORS show again; the dev server ignores test builds ([7929ae6](https://github.com/IsmailAlamKhan/Melodesk/commit/7929ae6f442efc5b4320636f8bf2266623c3059d))
* covers load reliably, page colours sample the real image, lyrics layout ([549fe80](https://github.com/IsmailAlamKhan/Melodesk/commit/549fe80759a5a36b7d5cfa471c383e9c1084a511))
* global shortcuts no longer steal text selection from other apps ([b2b9562](https://github.com/IsmailAlamKhan/Melodesk/commit/b2b956232921cfc08796f6428540bdfe3758281e))
* keep the player bar visible by letting the layout grid row shrink ([2127514](https://github.com/IsmailAlamKhan/Melodesk/commit/212751429f994639475d5df006385241f077a693))
* Last.fm opens its approval page in the real browser ([f71ceec](https://github.com/IsmailAlamKhan/Melodesk/commit/f71ceec0871f9d902b50bcd73a493779edd2fdee))
* lyrics content starts below the top fade ([e917d7c](https://github.com/IsmailAlamKhan/Melodesk/commit/e917d7c752a77a9f9d22cfb46246d5f516403fcf))
* playlist header showed BOOKMARK_BORDER instead of a Save button ([4ee92ff](https://github.com/IsmailAlamKhan/Melodesk/commit/4ee92ff80df5e39a2e28fd1a9dbfe1a8833b057b))
* plugins see settings as you type them ([dbaa4fe](https://github.com/IsmailAlamKhan/Melodesk/commit/dbaa4fe5b681c4546ede7a8a8cda22fdce4a8919))
* register Discord presence state and take the application ID as a setting ([0ad577e](https://github.com/IsmailAlamKhan/Melodesk/commit/0ad577e8b3bced96b5e3e4980aeb7510965fa4c8))
* shortcut fields could not be cancelled or assigned on macOS ([e7df3c4](https://github.com/IsmailAlamKhan/Melodesk/commit/e7df3c4212032f0447c63c4522c5bb35100e28cf))
* show a pointer cursor on clickable controls ([26c41e7](https://github.com/IsmailAlamKhan/Melodesk/commit/26c41e7877ebd9c269c3d6392db58fe495edb126))
* size tile width to its content so square covers stay inside the card ([8cb10cd](https://github.com/IsmailAlamKhan/Melodesk/commit/8cb10cd67c17505ed57386d2d282141e46f445ed))
* size video tiles 16:9 instead of letting the square artwork box win ([bf8182e](https://github.com/IsmailAlamKhan/Melodesk/commit/bf8182eebd48709d0c445f607de5ba39af19fec9))
* switching to video shows the player window ([9e68fab](https://github.com/IsmailAlamKhan/Melodesk/commit/9e68fab126dcc77e337b0e3dcbf8f48f43309d4a))
* tapping a queue item plays it ([dbf396a](https://github.com/IsmailAlamKhan/Melodesk/commit/dbf396a15ead4419d00d768c4db769f55bd074eb))
* the cover's glow is a soft ambient copy, not a clipped shadow ([e702a65](https://github.com/IsmailAlamKhan/Melodesk/commit/e702a659e1e7c74366329b3a403b172048f8ed6b))
* whole rows are clickable, failed covers do not show a broken icon ([4e5eefa](https://github.com/IsmailAlamKhan/Melodesk/commit/4e5eefae4e49a4531cc17d47174745cab1a87d93))


### Reverts

* keep Material Expressive colour, restore the original components ([9169fe9](https://github.com/IsmailAlamKhan/Melodesk/commit/9169fe94860a38d3efd42fe90736aab79cfebf86))
