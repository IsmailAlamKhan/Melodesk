//! OS integration that lives outside the webviews: tray with playback controls (the macOS
//! "menu bar mini player"), the macOS app menu, window vibrancy, close-to-tray, launch at
//! login, and track-change notifications. All of it reads player state that the bridge
//! reports; it never touches playback itself except by sending the same typed commands the
//! UI sends.

use std::sync::Mutex;

use serde::Deserialize;
#[cfg(desktop)]
use tauri::{
    image::Image,
    menu::{Menu, MenuItem, PredefinedMenuItem, Submenu},
    tray::TrayIconBuilder,
    WindowEvent,
};
use tauri::{AppHandle, Manager, Runtime};

#[cfg(desktop)]
use crate::player::{self, PlayerCommand, MAIN_LABEL};
#[cfg(desktop)]
use crate::settings;

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct NowPlaying {
    pub title: String,
    pub artist: String,
    pub playing: bool,
    pub artwork_url: Option<String>,
    pub video_id: Option<String>,
}

/// Text for every native menu item, supplied by the UI in the current language. Defaults are
/// English so the tray is usable before the UI has loaded.
#[derive(Debug, Clone, Deserialize)]
#[cfg_attr(not(desktop), allow(dead_code))]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Labels {
    pub play: String,
    pub pause: String,
    pub next: String,
    pub previous: String,
    pub show: String,
    pub quit: String,
    pub nothing_playing: String,
    pub playback: String,
    pub about: String,
}

impl Default for Labels {
    fn default() -> Self {
        Self {
            play: "Play".into(),
            pause: "Pause".into(),
            next: "Next".into(),
            previous: "Previous".into(),
            show: "Show Melodesk".into(),
            quit: "Quit Melodesk".into(),
            nothing_playing: "Nothing playing".into(),
            playback: "Playback".into(),
            about: "About Melodesk".into(),
        }
    }
}

/// The macOS app-menu "Playback" submenu and its items.
#[cfg(desktop)]
struct MacMenu<R: Runtime> {
    playback: Submenu<R>,
    play_pause: MenuItem<R>,
    next: MenuItem<R>,
    previous: MenuItem<R>,
    about: MenuItem<R>,
}

/// Menu items whose text follows playback or language, kept so they can be updated in place.
pub struct NativeState<R: Runtime> {
    pub now_playing: Mutex<NowPlaying>,
    labels: Mutex<Labels>,
    #[cfg(desktop)]
    tray_title: MenuItem<R>,
    #[cfg(desktop)]
    tray_play_pause: MenuItem<R>,
    #[cfg(desktop)]
    tray_next: MenuItem<R>,
    #[cfg(desktop)]
    tray_previous: MenuItem<R>,
    #[cfg(desktop)]
    tray_show: MenuItem<R>,
    #[cfg(desktop)]
    tray_quit: MenuItem<R>,
    #[cfg(desktop)]
    mac: Option<MacMenu<R>>,
    #[cfg(not(desktop))]
    _runtime: std::marker::PhantomData<fn() -> R>,
}

#[cfg(desktop)]
const ID_TITLE: &str = "np.title";
#[cfg(desktop)]
const ID_PLAY_PAUSE: &str = "np.playpause";
#[cfg(desktop)]
const ID_NEXT: &str = "np.next";
#[cfg(desktop)]
const ID_PREVIOUS: &str = "np.previous";
#[cfg(desktop)]
const ID_SHOW: &str = "app.show";
#[cfg(desktop)]
const ID_QUIT: &str = "app.quit";
#[cfg(desktop)]
const ID_ABOUT: &str = "app.about";

#[cfg(desktop)]
const TRAY_ICON: &[u8] = include_bytes!("../icons/tray.png");

#[cfg(not(desktop))]
pub fn setup<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    app.manage(NativeState::<R> {
        now_playing: Mutex::new(NowPlaying::default()),
        labels: Mutex::new(Labels::default()),
        _runtime: std::marker::PhantomData,
    });
    Ok(())
}

#[cfg(desktop)]
pub fn setup<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    // --- tray ---------------------------------------------------------------
    let tray_title = MenuItem::with_id(app, ID_TITLE, "Nothing playing", false, None::<&str>)?;
    let tray_play_pause = MenuItem::with_id(app, ID_PLAY_PAUSE, "Play", true, None::<&str>)?;
    let next = MenuItem::with_id(app, ID_NEXT, "Next", true, None::<&str>)?;
    let previous = MenuItem::with_id(app, ID_PREVIOUS, "Previous", true, None::<&str>)?;
    let show = MenuItem::with_id(app, ID_SHOW, "Show Melodesk", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, ID_QUIT, "Quit Melodesk", true, None::<&str>)?;
    let tray_menu = Menu::with_items(
        app,
        &[
            &tray_title,
            &PredefinedMenuItem::separator(app)?,
            &tray_play_pause,
            &next,
            &previous,
            &PredefinedMenuItem::separator(app)?,
            &show,
            &quit,
        ],
    )?;
    let icon = Image::from_bytes(TRAY_ICON)?;
    TrayIconBuilder::with_id("main")
        .icon(icon)
        .icon_as_template(true)
        .tooltip("Melodesk")
        .menu(&tray_menu)
        .show_menu_on_left_click(true)
        .build(app)?;

    // --- macOS app menu with a Playback submenu -----------------------------
    #[cfg(not(target_os = "macos"))]
    let mac: Option<MacMenu<R>> = None;
    #[cfg(target_os = "macos")]
    let mac = {
        let menu = Menu::default(app)?;
        let play_pause = MenuItem::with_id(app, ID_PLAY_PAUSE, "Play", true, Some("Space"))?;
        let next_item = MenuItem::with_id(app, ID_NEXT, "Next", true, Some("Cmd+Right"))?;
        let previous_item =
            MenuItem::with_id(app, ID_PREVIOUS, "Previous", true, Some("Cmd+Left"))?;
        let about = MenuItem::with_id(app, ID_ABOUT, "About Melodesk", true, None::<&str>)?;
        let playback = Submenu::with_items(
            app,
            "Playback",
            true,
            &[
                &play_pause,
                &next_item,
                &previous_item,
                &PredefinedMenuItem::separator(app)?,
                &about,
            ],
        )?;
        menu.append(&playback)?;
        app.set_menu(menu)?;
        Some(MacMenu {
            playback,
            play_pause,
            next: next_item,
            previous: previous_item,
            about,
        })
    };

    app.manage(NativeState {
        now_playing: Mutex::new(NowPlaying::default()),
        labels: Mutex::new(Labels::default()),
        tray_title,
        tray_play_pause,
        tray_next: next,
        tray_previous: previous,
        tray_show: show,
        tray_quit: quit,
        mac,
    });

    app.on_menu_event(|app, event| match event.id().as_ref() {
        ID_PLAY_PAUSE => player::dispatch(app, PlayerCommand::Toggle),
        ID_NEXT => player::dispatch(app, PlayerCommand::Next),
        ID_PREVIOUS => player::dispatch(app, PlayerCommand::Previous),
        ID_SHOW => show_main(app),
        ID_ABOUT => {
            show_main(app);
            let _ = tauri::Emitter::emit_to(app, MAIN_LABEL, "app:navigate", "/settings");
        }
        ID_QUIT => app.exit(0),
        _ => {}
    });

    // --- main window: vibrancy + close-to-tray ------------------------------
    if let Some(main) = app.get_webview_window(MAIN_LABEL) {
        #[cfg(target_os = "macos")]
        {
            use window_vibrancy::{apply_vibrancy, NSVisualEffectMaterial};
            let _ = apply_vibrancy(&main, NSVisualEffectMaterial::Sidebar, None, Some(10.0));
        }
        #[cfg(target_os = "windows")]
        {
            use window_vibrancy::{apply_acrylic, apply_mica};
            if apply_mica(&main, None).is_err() {
                let _ = apply_acrylic(&main, Some((18, 18, 18, 125)));
            }
        }
        let handle = app.clone();
        main.on_window_event(move |event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if settings::current(&handle).close_to_tray {
                    api.prevent_close();
                    if let Some(w) = handle.get_webview_window(MAIN_LABEL) {
                        let _ = w.hide();
                    }
                } else {
                    handle.exit(0);
                }
            }
        });
    }
    Ok(())
}

#[cfg(desktop)]
pub fn show_main<R: Runtime>(app: &AppHandle<R>) {
    if let Some(w) = app.get_webview_window(MAIN_LABEL) {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

/// Only the global "show/hide" shortcut uses this.
#[cfg(all(desktop, feature = "shortcuts"))]
pub fn toggle_main<R: Runtime>(app: &AppHandle<R>) {
    if let Some(w) = app.get_webview_window(MAIN_LABEL) {
        if w.is_visible().unwrap_or(false) && w.is_focused().unwrap_or(false) {
            let _ = w.hide();
        } else {
            show_main(app);
        }
    }
}

/// Re-apply every piece of native menu text from the current labels and now-playing state.
#[cfg(desktop)]
fn refresh_texts<R: Runtime>(app: &AppHandle<R>, state: &NativeState<R>) {
    let (Ok(labels), Ok(np)) = (state.labels.lock(), state.now_playing.lock()) else {
        return;
    };
    let title = if np.title.is_empty() {
        labels.nothing_playing.clone()
    } else if np.artist.is_empty() {
        np.title.clone()
    } else {
        format!("{} — {}", np.title, np.artist)
    };
    let play_pause = if np.playing {
        &labels.pause
    } else {
        &labels.play
    };
    let _ = state.tray_title.set_text(&title);
    let _ = state.tray_play_pause.set_text(play_pause);
    let _ = state.tray_next.set_text(&labels.next);
    let _ = state.tray_previous.set_text(&labels.previous);
    let _ = state.tray_show.set_text(&labels.show);
    let _ = state.tray_quit.set_text(&labels.quit);
    if let Some(mac) = &state.mac {
        let _ = mac.playback.set_text(&labels.playback);
        let _ = mac.play_pause.set_text(play_pause);
        let _ = mac.next.set_text(&labels.next);
        let _ = mac.previous.set_text(&labels.previous);
        let _ = mac.about.set_text(&labels.about);
    }
    if let Some(tray) = app.tray_by_id("main") {
        let _ = tray.set_tooltip(Some(if np.title.is_empty() {
            "Melodesk".to_string()
        } else {
            title
        }));
    }
}

/// The UI sends the menu text in the current language whenever it changes.
#[tauri::command]
pub fn set_native_labels<R: Runtime>(app: AppHandle<R>, labels: Labels) -> Result<(), String> {
    let state = app
        .try_state::<NativeState<R>>()
        .ok_or("native menus are not ready")?;
    *state.labels.lock().map_err(|_| "labels lock poisoned")? = labels;
    #[cfg(desktop)]
    refresh_texts(&app, &state);
    #[cfg(not(desktop))]
    let _ = &app;
    Ok(())
}

/// Fold a bridge event into native state. The payload is untrusted: only a few string
/// fields are read, truncated, and used for display.
pub fn observe<R: Runtime>(app: &AppHandle<R>, event: &serde_json::Value) {
    let kind = event.get("type").and_then(|t| t.as_str()).unwrap_or("");
    let state = match app.try_state::<NativeState<R>>() {
        Some(s) => s,
        None => return,
    };
    let mut np = match state.now_playing.lock() {
        Ok(np) => np,
        Err(_) => return,
    };
    let before = np.clone();
    match kind {
        "track" => {
            let track = event.get("track");
            let s = |k: &str| {
                track
                    .and_then(|t| t.get(k))
                    .and_then(|v| v.as_str())
                    .map(|v| v.chars().take(200).collect::<String>())
            };
            np.title = s("title").unwrap_or_default();
            np.artist = s("artist").unwrap_or_default();
            np.video_id = s("videoId");
            np.artwork_url = s("artworkUrl").filter(|u| u.starts_with("https://"));
        }
        "state" => {
            np.playing = event
                .get("state")
                .and_then(|s| s.get("playing"))
                .and_then(|p| p.as_bool())
                .unwrap_or(false);
        }
        _ => return,
    }
    if *np == before {
        return;
    }
    let snapshot = np.clone();
    drop(np);

    #[cfg(desktop)]
    {
        refresh_texts(app, &state);

        #[cfg(target_os = "linux")]
        crate::media::update(app, &snapshot);

        let track_changed =
            kind == "track" && !snapshot.title.is_empty() && snapshot.video_id != before.video_id;
        if track_changed && settings::current(app).notify_on_track_change {
            let focused = app
                .get_webview_window(MAIN_LABEL)
                .and_then(|w| w.is_focused().ok())
                .unwrap_or(false);
            if !focused {
                use tauri_plugin_notification::NotificationExt;
                let _ = app
                    .notification()
                    .builder()
                    .title(&snapshot.title)
                    .body(&snapshot.artist)
                    .show();
            }
        }
    }
    #[cfg(target_os = "android")]
    crate::mobile_player::update_metadata(app, &snapshot);
    #[cfg(not(any(desktop, target_os = "android")))]
    let _ = snapshot;
}

pub fn apply_autostart<R: Runtime>(app: &AppHandle<R>, enabled: bool) -> tauri::Result<()> {
    #[cfg(desktop)]
    {
        use tauri_plugin_autostart::ManagerExt;
        let manager = app.autolaunch();
        let result = if enabled {
            manager.enable()
        } else {
            manager.disable()
        };
        result.map_err(|e| tauri::Error::Anyhow(anyhow::anyhow!(e.to_string())))
    }
    #[cfg(not(desktop))]
    {
        let _ = (app, enabled);
        Ok(())
    }
}

/// Floating always-on-top mini player: our own UI loaded on the `/mini` route in a small window.
#[tauri::command]
pub fn open_mini_player<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    #[cfg(desktop)]
    {
        use tauri::{WebviewUrl, WebviewWindowBuilder};
        if let Some(w) = app.get_webview_window(crate::player::MINI_LABEL) {
            w.show().map_err(|e| e.to_string())?;
            w.set_focus().map_err(|e| e.to_string())?;
            return Ok(());
        }
        let builder = WebviewWindowBuilder::new(
            &app,
            crate::player::MINI_LABEL,
            WebviewUrl::App("index.html?window=mini".into()),
        )
        .title("Melodesk Mini")
        .inner_size(360.0, 120.0)
        .min_inner_size(240.0, 72.0)
        .always_on_top(true)
        .decorations(false)
        .resizable(true)
        .skip_taskbar(true);
        #[cfg(target_os = "macos")]
        let builder = builder.transparent(true);
        builder.build().map_err(|e| e.to_string())?;
        Ok(())
    }
    #[cfg(not(desktop))]
    {
        let _ = app;
        Err("mini player is not available on mobile".into())
    }
}

/// The window label of the floating lyrics overlay.
#[cfg(desktop)]
const LYRICS_OVERLAY_LABEL: &str = "lyrics-overlay";

/// A transparent, always-on-top strip that shows the line being sung, on top of other windows.
/// Its content is our own UI (`?window=lyrics`); the main window sends it the lines.
#[tauri::command]
pub fn open_lyrics_overlay<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    #[cfg(desktop)]
    {
        use tauri::{WebviewUrl, WebviewWindowBuilder};
        if let Some(w) = app.get_webview_window(LYRICS_OVERLAY_LABEL) {
            w.show().map_err(|e| e.to_string())?;
            return Ok(());
        }
        let builder = WebviewWindowBuilder::new(
            &app,
            LYRICS_OVERLAY_LABEL,
            WebviewUrl::App("index.html?window=lyrics".into()),
        )
        .title("Melodesk Lyrics")
        .inner_size(820.0, 150.0)
        .min_inner_size(320.0, 90.0)
        .always_on_top(true)
        .decorations(false)
        .resizable(true)
        .skip_taskbar(true)
        .transparent(true);
        builder.build().map_err(|e| e.to_string())?;
        Ok(())
    }
    #[cfg(not(desktop))]
    {
        let _ = app;
        Err("lyrics overlay is not available on mobile".into())
    }
}
