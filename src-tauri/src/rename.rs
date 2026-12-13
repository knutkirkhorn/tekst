use std::{io, path::Path};
use tauri_plugin_fs::FsExt;

#[tauri::command]
pub fn rename_entry(
    app: tauri::AppHandle,
    path: String,
    name: String,
    directory: Option<String>,
    is_directory: bool,
) -> Result<(), String> {
    let source = Path::new(&path);
    if !source.is_absolute()
        || Path::new(&name).file_name() != Some(name.as_ref())
        || name.contains(['/', '\\', ':', '\0'])
    {
        return Err("Enter a name without a path.".into());
    }
    let destination = match directory {
        Some(_) if is_directory => return Err("Folders can only be renamed in place.".into()),
        Some(directory) => {
            let folder = Path::new(&directory);
            if !folder.is_absolute() || !folder.is_dir() {
                return Err("Invalid destination folder.".into());
            }
            // Resolve parent links before checking scope since the new file does not exist yet.
            folder.canonicalize().map_err(|e| e.to_string())?.join(name)
        }
        None => source.with_file_name(name),
    };
    let scope = app.fs_scope();
    if !scope.is_allowed(source) || !scope.is_allowed(&destination) {
        return Err("Path is outside the permitted folder.".into());
    }
    let metadata = source.symlink_metadata().map_err(|e| e.to_string())?;
    if (is_directory && !metadata.is_dir()) || (!is_directory && !metadata.is_file()) {
        return Err("Expected a regular file or folder of the selected type.".into());
    }
    rename_exclusive(source, &destination).map_err(|error| {
        if error.kind() == io::ErrorKind::AlreadyExists {
            "A file or folder with that name already exists.".into()
        } else {
            error.to_string()
        }
    })
}

#[cfg(windows)]
fn rename_exclusive(source: &Path, destination: &Path) -> io::Result<()> {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::Storage::FileSystem::MoveFileExW;
    let wide = |p: &Path| p.as_os_str().encode_wide().chain([0]).collect::<Vec<_>>();
    let (from, to) = (wide(source), wide(destination));
    // Both buffers are NUL-terminated and live through the call. Omit MOVEFILE_REPLACE_EXISTING.
    if unsafe { MoveFileExW(from.as_ptr(), to.as_ptr(), 0) } == 0 {
        return Err(io::Error::last_os_error());
    }
    Ok(())
}

#[cfg(any(target_vendor = "apple", target_os = "linux", target_os = "android"))]
fn rename_exclusive(source: &Path, destination: &Path) -> io::Result<()> {
    use std::{ffi::CString, os::unix::ffi::OsStrExt};
    let from = CString::new(source.as_os_str().as_bytes())?;
    let to = CString::new(destination.as_os_str().as_bytes())?;
    // Both C strings remain valid until the system call returns.
    #[cfg(target_vendor = "apple")]
    let result = unsafe { libc::renamex_np(from.as_ptr(), to.as_ptr(), libc::RENAME_EXCL) };
    #[cfg(any(target_os = "linux", target_os = "android"))]
    let result = unsafe {
        libc::syscall(
            libc::SYS_renameat2,
            libc::AT_FDCWD,
            from.as_ptr(),
            libc::AT_FDCWD,
            to.as_ptr(),
            libc::RENAME_NOREPLACE,
        )
    };
    if result != 0 {
        return Err(io::Error::last_os_error());
    }
    Ok(())
}

#[test]
fn rename_preserves_contents_and_rejects_collisions() -> io::Result<()> {
    use std::fs;
    let dir = std::env::temp_dir().join(format!("tekst-rename-{}", std::process::id()));
    fs::create_dir(&dir)?;
    let source = dir.join("original.txt");
    let folder = dir.join("nested");
    fs::create_dir(&folder)?;
    let taken = folder.join("taken.txt");
    let target = folder.join("original.txt");
    fs::write(&source, "original")?;
    fs::write(&taken, "existing")?;
    assert!(rename_exclusive(&source, &taken).is_err());
    assert_eq!(fs::read_to_string(&taken)?, "existing");
    rename_exclusive(&source, &target)?;
    assert!(!source.exists());
    assert_eq!(fs::read_to_string(&target)?, "original");
    let renamed = dir.join("renamed");
    fs::create_dir(&renamed)?;
    assert!(rename_exclusive(&folder, &renamed).is_err());
    fs::remove_dir(&renamed)?;
    rename_exclusive(&folder, &renamed)?;
    assert_eq!(
        fs::read_to_string(renamed.join("original.txt"))?,
        "original"
    );
    rename_exclusive(&renamed, &folder)?;
    rename_exclusive(&target, &source)?;
    fs::remove_file(taken)?;
    fs::remove_file(source)?;
    fs::remove_dir(folder)?;
    fs::remove_dir(dir)
}
