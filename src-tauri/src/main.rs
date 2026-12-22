#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod fit;

use std::{
    fs::{self, File},
    io::Write,
    path::PathBuf,
    sync::Mutex,
};
use tauri::{
    ipc::{InvokeBody, Request, Response},
    State, WebviewWindow,
};

/// The export in progress. Data goes to a ".part" file first, so a cancelled or failed
/// export never damages a file that already has the chosen name.
struct Save {
    target: PathBuf,
    part: PathBuf,
    file: File,
}
#[derive(Default)]
struct Current(Mutex<Option<Save>>);

fn text(e: impl std::fmt::Display) -> String {
    e.to_string()
}

fn begin(target: PathBuf) -> std::io::Result<Save> {
    let mut part = target.clone().into_os_string();
    part.push(".part");
    let part = PathBuf::from(part);
    Ok(Save { file: File::create(&part)?, target, part })
}

fn finish(mut save: Save) -> std::io::Result<()> {
    save.file.flush()?;
    save.file.sync_all()?;
    fs::rename(&save.part, &save.target)
}

/// Asks where to save. Returns false when the person cancels.
#[tauri::command]
async fn save_begin(name: String, current: State<'_, Current>) -> Result<bool, String> {
    let ext = name.rsplit('.').next().unwrap_or_default().to_owned();
    let dialog = rfd::AsyncFileDialog::new().set_file_name(&name).add_filter(&ext, &[&ext]);
    let Some(file) = dialog.save_file().await else { return Ok(false) };
    let save = begin(file.path().to_path_buf()).map_err(text)?;
    *current.0.lock().map_err(text)? = Some(save);
    Ok(true)
}

#[tauri::command]
async fn save_chunk(request: Request<'_>, current: State<'_, Current>) -> Result<(), String> {
    let InvokeBody::Raw(bytes) = request.body() else { return Err("expected raw bytes".into()) };
    let mut guard = current.0.lock().map_err(text)?;
    guard.as_mut().ok_or("no export in progress")?.file.write_all(bytes).map_err(text)
}

#[tauri::command]
async fn save_end(keep: bool, current: State<'_, Current>) -> Result<(), String> {
    let Some(save) = current.0.lock().map_err(text)?.take() else { return Ok(()) };
    if keep {
        finish(save).map_err(text)
    } else {
        fs::remove_file(&save.part).map_err(text)
    }
}

/// Body: width and height as u32, then RGBA pixels. Answer: the shapes as f32 numbers, see fit.rs.
#[tauri::command]
async fn rebuild(request: Request<'_>) -> Result<Response, String> {
    let InvokeBody::Raw(body) = request.body() else { return Err("expected raw bytes".into()) };
    let body = body.clone();
    let shapes = tauri::async_runtime::spawn_blocking(move || {
        let size = |at: usize| Some(u32::from_le_bytes(body.get(at..at + 4)?.try_into().ok()?) as usize);
        let (w, h) = (size(0)?, size(4)?);
        let fits = (16..=4096).contains(&w) && (16..=4096).contains(&h) && body.len() == 8 + w * h * 4;
        fits.then(|| fit::rebuild(&body[8..], w, h, (w * h / 14).clamp(4000, 26000), 300))
    }).await.map_err(text)?.ok_or("wrong picture size")?;
    Ok(Response::new(shapes.iter().flat_map(|v| v.to_le_bytes()).collect::<Vec<u8>>()))
}

#[tauri::command]
fn fullscreen(on: bool, window: WebviewWindow) -> Result<(), String> {
    window.set_fullscreen(on).map_err(text)
}

fn main() {
    tauri::Builder::default()
        .manage(Current::default())
        .invoke_handler(tauri::generate_handler![save_begin, save_chunk, save_end, rebuild, fullscreen])
        .run(tauri::generate_context!())
        .expect("could not start Selah");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn target_is_only_replaced_when_finished() {
        let target = std::env::temp_dir().join(format!("selah-test-{}.mp4", std::process::id()));
        fs::write(&target, "old").unwrap();
        let mut save = begin(target.clone()).unwrap();
        save.file.write_all(b"new").unwrap();
        assert_eq!(fs::read(&target).unwrap(), b"old");
        let part = save.part.clone();
        finish(save).unwrap();
        assert_eq!(fs::read(&target).unwrap(), b"new");
        assert!(!part.exists());
        fs::remove_file(target).unwrap();
    }
}
