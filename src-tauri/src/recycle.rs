use std::path::Path;
use tauri_plugin_fs::FsExt;

fn validate_entry(root: &Path, path: &Path, is_directory: bool) -> Result<(), String> {
    if !root.is_absolute() || !path.is_absolute() || path.file_name().is_none() {
        return Err("Invalid path.".into());
    }
    let metadata = path.symlink_metadata().map_err(|e| e.to_string())?;
    if (is_directory && !metadata.is_dir()) || (!is_directory && !metadata.is_file()) {
        return Err("The item changed or is a symbolic link.".into());
    }
    let root = root.canonicalize().map_err(|e| e.to_string())?;
    let resolved = path.canonicalize().map_err(|e| e.to_string())?;
    if resolved == root || !resolved.starts_with(root) {
        return Err("Only items inside the open folder can be deleted.".into());
    }
    Ok(())
}

#[tauri::command]
pub async fn trash_entry(
    app: tauri::AppHandle,
    root: String,
    path: String,
    is_directory: bool,
) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || {
        let path = Path::new(&path);
        if !app.fs_scope().is_allowed(path) {
            return Err("Path is outside the permitted folder.".into());
        }
        validate_entry(Path::new(&root), path, is_directory)?;
        trash::delete(path).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[test]
fn only_accepts_matching_items_inside_root() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR"));
    let folder = root.join("src");
    let file = folder.join("lib.rs");
    assert!(validate_entry(root, &folder, true).is_ok());
    assert!(validate_entry(root, &file, false).is_ok());
    assert!(validate_entry(root, &file, true).is_err());
    assert!(validate_entry(root, root, true).is_err());
    assert!(validate_entry(&folder, &root.join("Cargo.toml"), false).is_err());
}
