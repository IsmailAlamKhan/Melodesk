//! Android native YouTube Music player bridge.
//!
//! On desktop, Melodesk spawns a hidden second Tauri webview window (`player.rs`) running
//! `https://music.youtube.com/`. Tauri 2 on mobile allows only one Tauri-managed webview, so on
//! Android this module delegates to a native Kotlin plugin (`YtmPlayerPlugin`) that hosts a
//! dedicated `BackgroundWebView` and a `mediaPlayback` foreground service (`YtmPlayerService`).
//!
//! Trust model: identical to desktop. `music.youtube.com` can only push opaque JSON strings via
//! `window.__melodeskHost__.emit(json)`; the plugin enforces host & byte limits and forwards the
//! raw JSON through a Rust `Channel` to `player::handle_bridge_event`, which routes it to the UI
//! for strict Zod validation. Commands from UI -> Rust are serde-validated by
//! `PlayerCommand::validate` before crossing into Kotlin.

use serde::Serialize;
use tauri::{
    ipc::{Channel, InvokeResponseBody},
    plugin::{Builder, PluginHandle, TauriPlugin},
    AppHandle, Emitter, Manager, Runtime,
};

use crate::native::NowPlaying;
use crate::player::{self, PlayerCommand, MAIN_LABEL, MAX_EVENT_BYTES};

struct MobilePlayerState<R: Runtime>(PluginHandle<R>);

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct InitPlayerPayload {
    bridge_script: &'static str,
    on_event: Channel<serde_json::Value>,
    enabled: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct EnabledPayload {
    enabled: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct CommandPayload {
    command_json: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct VisiblePayload {
    visible: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct MetadataPayload {
    title: String,
    artist: String,
    playing: bool,
    artwork_url: Option<String>,
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("ytm-player")
        .setup(|app, api| {
            let handle = api.register_android_plugin("app.melodesk.desktop", "YtmPlayerPlugin")?;
            app.manage(MobilePlayerState(handle));
            Ok(())
        })
        .build()
}

fn plugin_handle<R: Runtime>(app: &AppHandle<R>) -> Result<PluginHandle<R>, String> {
    app.try_state::<MobilePlayerState<R>>()
        .map(|s| s.0.clone())
        .ok_or_else(|| "mobile player plugin is not available".to_string())
}

fn handle_mobile_envelope<R: Runtime>(app: &AppHandle<R>, envelope: &serde_json::Value) {
    let kind = envelope.get("kind").and_then(|v| v.as_str()).unwrap_or("");
    match kind {
        "bridge" => {
            let Some(raw) = envelope.get("raw").and_then(|v| v.as_str()) else {
                return;
            };
            if raw.len() > MAX_EVENT_BYTES {
                return;
            }
            if let Ok(event) = serde_json::from_str::<serde_json::Value>(raw) {
                if let Err(e) = player::handle_bridge_event(app, event) {
                    eprintln!("[mobile_player] bridge event rejected: {e}");
                }
            }
        }
        "visible" => {
            let visible = envelope
                .get("visible")
                .and_then(|v| v.as_bool())
                .unwrap_or(false);
            let _ = app.emit_to(MAIN_LABEL, "player:visible", visible);
        }
        "action" => {
            let action = envelope
                .get("action")
                .and_then(|v| v.as_str())
                .unwrap_or("");
            let cmd = match action {
                "play" => Some(PlayerCommand::Play),
                "pause" => Some(PlayerCommand::Pause),
                "toggle" => Some(PlayerCommand::Toggle),
                "next" => Some(PlayerCommand::Next),
                "previous" => Some(PlayerCommand::Previous),
                "seek" => envelope
                    .get("seconds")
                    .and_then(|v| v.as_f64())
                    .filter(|s| s.is_finite() && *s >= 0.0)
                    .map(|seconds| PlayerCommand::Seek { seconds }),
                _ => None,
            };
            if let Some(cmd) = cmd {
                player::dispatch(app, cmd);
            }
        }
        _ => {}
    }
}

pub fn setup<R: Runtime>(app: &AppHandle<R>, youtube_enabled: bool) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let Ok(handle) = plugin_handle(&app) else {
            eprintln!("[mobile_player] plugin state missing");
            return;
        };
        let app_for_channel = app.clone();
        let on_event = Channel::<serde_json::Value>::new(move |body| {
            let InvokeResponseBody::Json(envelope_str) = body else {
                return Ok(());
            };
            let Ok(envelope) = serde_json::from_str::<serde_json::Value>(&envelope_str) else {
                return Ok(());
            };
            handle_mobile_envelope(&app_for_channel, &envelope);
            Ok(())
        });
        if let Err(e) = handle
            .run_mobile_plugin_async::<()>(
                "initPlayer",
                InitPlayerPayload {
                    bridge_script: player::BRIDGE_SCRIPT,
                    on_event,
                    enabled: youtube_enabled,
                },
            )
            .await
        {
            eprintln!("[mobile_player] initPlayer failed: {e}");
        }
    });
}

pub async fn set_enabled<R: Runtime>(app: &AppHandle<R>, enabled: bool) -> Result<(), String> {
    let handle = plugin_handle(app)?;
    handle
        .run_mobile_plugin_async::<()>("setEnabled", EnabledPayload { enabled })
        .await
        .map_err(|e| e.to_string())
}

pub async fn dispatch_command<R: Runtime>(
    app: &AppHandle<R>,
    command_json: String,
) -> Result<(), String> {
    let handle = plugin_handle(app)?;
    handle
        .run_mobile_plugin_async::<()>("dispatchCommand", CommandPayload { command_json })
        .await
        .map_err(|e| e.to_string())
}

pub async fn set_visible<R: Runtime>(app: &AppHandle<R>, visible: bool) -> Result<(), String> {
    let handle = plugin_handle(app)?;
    handle
        .run_mobile_plugin_async::<()>("setVisible", VisiblePayload { visible })
        .await
        .map_err(|e| e.to_string())
}

#[derive(serde::Deserialize)]
struct AccentReply {
    color: Option<String>,
}

/// The wallpaper colour (Android 12 and later), or none.
pub async fn system_accent<R: Runtime>(app: &AppHandle<R>) -> Option<String> {
    let handle = plugin_handle(app).ok()?;
    handle
        .run_mobile_plugin_async::<AccentReply>("systemAccent", serde_json::json!({}))
        .await
        .ok()?
        .color
}

pub async fn reload<R: Runtime>(app: &AppHandle<R>) -> Result<(), String> {
    let handle = plugin_handle(app)?;
    handle
        .run_mobile_plugin_async::<()>("reload", serde_json::json!({}))
        .await
        .map_err(|e| e.to_string())
}

pub fn update_metadata<R: Runtime>(app: &AppHandle<R>, np: &NowPlaying) {
    let Ok(handle) = plugin_handle(app) else {
        return;
    };
    let payload = MetadataPayload {
        title: np.title.clone(),
        artist: np.artist.clone(),
        playing: np.playing,
        artwork_url: np.artwork_url.clone(),
    };
    tauri::async_runtime::spawn(async move {
        if let Err(e) = handle
            .run_mobile_plugin_async::<()>("updateMetadata", payload)
            .await
        {
            eprintln!("[mobile_player] updateMetadata failed: {e}");
        }
    });
}
