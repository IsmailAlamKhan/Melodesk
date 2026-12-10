//! Melodesk desktop shell.
//!
//! The Rust side is deliberately thin: it owns windows, OS integration and a narrow IPC
//! surface. All playback happens inside the official music.youtube.com web player, which
//! runs in its own webview window (see [`player`]).

mod accent;
mod cloud;
mod control;
#[cfg(desktop)]
mod deeplink;
#[cfg(all(desktop, feature = "discord"))]
mod discord;
#[cfg(not(all(desktop, feature = "discord")))]
#[path = "discord_off.rs"]
mod discord;
mod github;
mod local;
#[cfg(target_os = "linux")]
mod media;
#[cfg(target_os = "android")]
mod mobile_player;
mod native;
mod net;
mod player;
mod server;
mod settings;
mod shortcuts;
mod sync;
mod vault;

/// The optional native modules compiled into this build. The UI turns off the features that need
/// a module that is not here (see `requires` in `src/core/feature.ts`).
#[tauri::command]
fn native_modules() -> Vec<&'static str> {
    let mut modules = Vec::new();
    if cfg!(all(desktop, feature = "discord")) {
        modules.push("discord");
    }
    if cfg!(all(desktop, feature = "shortcuts")) {
        modules.push("shortcuts");
    }
    if cfg!(target_os = "linux") {
        modules.push("media-session");
    }
    if cfg!(target_os = "android") {
        modules.push("android");
    }
    modules
}

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(all(desktop, feature = "shortcuts"))]
    let builder = builder.plugin(tauri_plugin_global_shortcut::Builder::new().build());
    #[cfg(desktop)]
    let builder = builder
        .plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            deeplink::handle_argv(app, &argv);
        }))
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_updater::Builder::new().build());
    #[cfg(target_os = "android")]
    let builder = builder.plugin(mobile_player::init());
    builder
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:melodesk.db", migrations())
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            player::player_command,
            player::player_set_visible,
            player::player_reload,
            player::youtube_set_enabled,
            player::bridge_emit,
            settings::get_settings,
            settings::set_settings,
            discord::discord_set_activity,
            discord::discord_clear,
            native::open_mini_player,
            native::open_lyrics_overlay,
            native::set_native_labels,
            accent::system_accent,
            local::local_scan,
            local::local_read_file,
            local::local_artwork,
            local::local_lyrics_sidecar,
            local::local_set_active,
            local::local_report,
            local::local_write_tags,
            control::control_start,
            control::control_stop,
            server::sync_server_default,
            server::sync_server_check,
            server::sync_server_use,
            server::sync_server_get,
            server::sync_server_put,
            server::sync_server_version,
            server::sync_server_forget,
            github::sync_github_available,
            github::sync_github_start,
            github::sync_github_poll,
            github::sync_github_resume,
            github::sync_github_sign_out,
            cloud::sync_cloud_options,
            cloud::sync_use_cloud,
            sync::sync_set_folder,
            sync::sync_read,
            sync::sync_write,
            sync::sync_stamp,
            net::net_allow,
            net::net_text,
            net::net_bytes,
            net::radio_open,
            native_modules,
        ])
        .setup(|app| {
            let handle = app.handle().clone();
            let settings = settings::load(&handle);
            app.manage(local::LocalState::default());
            app.manage(control::ControlState::default());
            app.manage(net::NetState::default());
            app.manage(sync::SyncState::default());
            app.manage(github::GithubState::default());
            app.manage(server::ServerState::default());
            app.manage(settings::SettingsState(std::sync::Mutex::new(
                settings.clone(),
            )));
            discord::setup(&handle);
            #[cfg(desktop)]
            if settings::youtube_enabled(&handle) {
                player::create_player_window(&handle)?;
            }
            #[cfg(target_os = "android")]
            mobile_player::setup(&handle, settings::youtube_enabled(&handle));
            native::setup(&handle)?;
            #[cfg(target_os = "linux")]
            media::setup(&handle);
            #[cfg(desktop)]
            {
                deeplink::setup(&handle)?;
                if let Err(e) = shortcuts::apply(&handle, &settings.shortcuts) {
                    eprintln!("[shortcuts] {e}");
                }
                if let Some(main) = app.get_webview_window(player::MAIN_LABEL) {
                    main.set_focus().ok();
                }
                let show_handle = handle.clone();
                tauri::Listener::listen_any(&handle, "app:show-main", move |_| {
                    native::show_main(&show_handle);
                });
            }
            #[cfg(not(desktop))]
            let _ = settings;
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app, event| {
            // macOS: clicking the Dock icon with no visible window brings the app back.
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { .. } = event {
                native::show_main(app);
            }
            #[cfg(not(target_os = "macos"))]
            let _ = (app, event);
        });
}

fn migrations() -> Vec<tauri_plugin_sql::Migration> {
    use tauri_plugin_sql::{Migration, MigrationKind};
    vec![
        Migration {
            version: 1,
            description: "create settings and history tables",
            sql: include_str!("../migrations/0001_init.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "create the local music index",
            sql: include_str!("../migrations/0002_local_music.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 3,
            description: "keep ReplayGain data for local songs",
            sql: include_str!("../migrations/0003_local_replaygain.sql"),
            kind: MigrationKind::Up,
        },
    ]
}
