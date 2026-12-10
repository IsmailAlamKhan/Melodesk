//! The operating system's accent colour, for theming "from the system". Read when asked (the UI
//! asks again whenever its window comes back into view), so there is no watcher to leak or break.
//!
//! macOS: `NSColor.controlAccentColor`. Windows: the accent chosen in Personalisation. Linux: the
//! desktop portal's `accent-color` (GNOME 47+, KDE). Android 12+: the wallpaper colour Material You
//! uses, read by the player plugin. Anywhere it cannot be read the answer is none.

/// `#rrggbb` from channels between 0 and 1; none if any is outside that (the portal says "no
/// accent" that way).
#[cfg(any(target_os = "macos", target_os = "linux", test))]
fn hex(r: f64, g: f64, b: f64) -> Option<String> {
    let channel = |v: f64| (0.0..=1.0).contains(&v).then(|| (v * 255.0).round() as u8);
    Some(format!(
        "#{:02x}{:02x}{:02x}",
        channel(r)?,
        channel(g)?,
        channel(b)?
    ))
}

/// The colour in what `gdbus call … org.freedesktop.portal.Settings.Read` printed, for example
/// `(<<(0.2, 0.4, 0.8)>>,)`.
#[cfg(any(target_os = "linux", test))]
fn parse_portal(output: &str) -> Option<String> {
    let inner = output.rsplit_once('(')?.1.split_once(')')?.0;
    let mut channels = inner.split(',').map(|part| part.trim().parse::<f64>());
    let (r, g, b) = (
        channels.next()?.ok()?,
        channels.next()?.ok()?,
        channels.next()?.ok()?,
    );
    if channels.next().is_some() {
        return None;
    }
    hex(r, g, b)
}

#[cfg(target_os = "macos")]
fn read() -> Option<String> {
    use objc2_app_kit::{NSColor, NSColorSpace};
    let accent = NSColor::controlAccentColor();
    let srgb = accent.colorUsingColorSpace(&NSColorSpace::sRGBColorSpace())?;
    hex(
        srgb.redComponent(),
        srgb.greenComponent(),
        srgb.blueComponent(),
    )
}

#[cfg(target_os = "windows")]
fn read() -> Option<String> {
    use windows::UI::ViewManagement::{UIColorType, UISettings};
    let colour = UISettings::new()
        .ok()?
        .GetColorValue(UIColorType::Accent)
        .ok()?;
    Some(format!("#{:02x}{:02x}{:02x}", colour.R, colour.G, colour.B))
}

#[cfg(target_os = "linux")]
fn read() -> Option<String> {
    // `gdbus` ships with GLib, which every desktop that has the portal already uses.
    let output = std::process::Command::new("gdbus")
        .args([
            "call",
            "--session",
            "--timeout",
            "2",
            "--dest",
            "org.freedesktop.portal.Desktop",
            "--object-path",
            "/org/freedesktop/portal/desktop",
            "--method",
            "org.freedesktop.portal.Settings.Read",
            "org.freedesktop.appearance",
            "accent-color",
        ])
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    parse_portal(&String::from_utf8_lossy(&output.stdout))
}

#[cfg(not(any(
    target_os = "macos",
    target_os = "windows",
    target_os = "linux",
    target_os = "android"
)))]
fn read() -> Option<String> {
    None
}

#[cfg(not(target_os = "android"))]
#[tauri::command]
pub fn system_accent() -> Option<String> {
    read()
}

#[cfg(target_os = "android")]
#[tauri::command]
pub async fn system_accent<R: tauri::Runtime>(app: tauri::AppHandle<R>) -> Option<String> {
    crate::mobile_player::system_accent(&app).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn turns_channels_into_hex() {
        assert_eq!(hex(0.0, 0.5, 1.0).as_deref(), Some("#0080ff"));
        assert_eq!(hex(-1.0, 0.0, 0.0), None);
        assert_eq!(hex(0.0, 1.5, 0.0), None);
    }

    #[test]
    fn reads_what_the_portal_prints() {
        assert_eq!(
            parse_portal("(<<(0.0, 0.5, 1.0)>>,)\n").as_deref(),
            Some("#0080ff")
        );
        assert_eq!(
            parse_portal("(<(1.0, 0.0, 0.0)>,)").as_deref(),
            Some("#ff0000")
        );
        // No accent chosen, and answers that are not a colour.
        assert_eq!(parse_portal("(<<(-1.0, -1.0, -1.0)>>,)"), None);
        assert_eq!(parse_portal("(<<uint32 1>>,)"), None);
        assert_eq!(parse_portal(""), None);
    }
}
