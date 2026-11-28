use std::path::{Path, PathBuf};
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_fs::FsExt;

const GAME_GRANT_FILE: &str = "minecraft-directory-grant";

fn grant_file(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    app.path().app_data_dir().map(|p| p.join(GAME_GRANT_FILE)).map_err(|e| e.to_string())
}

fn grant_directory(app: &tauri::AppHandle, path: &Path) -> Result<(), String> {
    if !path.is_absolute() || !path.is_dir() || path.parent().is_none() {
        return Err("Select an existing Minecraft directory, not a drive root".into());
    }
    app.fs_scope().allow_directory(path, true).map_err(|e| e.to_string())
}

#[tauri::command]
async fn choose_game_directory(app: tauri::AppHandle) -> Result<Option<String>, String> {
    // Only a native picker may create a new persistent grant.
    let Some(selected) = app.dialog().file().blocking_pick_folder() else { return Ok(None) };
    let path = selected.into_path().map_err(|e| e.to_string())?;
    if !path.join("saves").is_dir() {
        return Err("The selected directory does not contain a saves folder".into());
    }
    grant_directory(&app, &path)?;
    let file = grant_file(&app)?;
    std::fs::create_dir_all(file.parent().ok_or("Invalid app data directory")?).map_err(|e| e.to_string())?;
    std::fs::write(file, path.to_string_lossy().as_bytes()).map_err(|e| e.to_string())?;
    Ok(Some(path.to_string_lossy().into_owned()))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .setup(|app| {
            let handle = app.handle();
            if let Ok(file) = grant_file(handle) {
                if let Ok(path) = std::fs::read_to_string(file) {
                    if let Err(error) = grant_directory(handle, Path::new(&path)) {
                        eprintln!("Could not restore Minecraft directory access: {error}");
                    }
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![choose_game_directory])
        .run(tauri::generate_context!())
        .expect("error while running Mapcraft");
}
