fn main() {
    // On Windows, `tauri.windows.conf.json` declares `binaries/eajdicom-cli`
    // as an `externalBin`, which `tauri_build::build()` validates at compile
    // time. Ensure a placeholder exists if the CLI sidecar hasn't been staged
    // yet so `cargo check`, `cargo test`, and `tauri dev` succeed out of the box.
    if let Ok(target) = std::env::var("TARGET") {
        if target.contains("windows") {
            let bin_dir = std::path::Path::new("binaries");
            let sidecar = bin_dir.join(format!("eajdicom-cli-{target}.exe"));
            if !sidecar.exists() {
                let _ = std::fs::create_dir_all(bin_dir);
                let _ = std::fs::File::create(&sidecar);
            }
        }
    }

    tauri_build::build();

    // `tauri_build` only embeds the Common Controls v6 manifest into `--bin`
    // targets (`rustc-link-arg-bins`). Emit an external side-by-side `.manifest`
    // with Common Controls v6 so `--lib` unit-test binaries load comctl32 v6
    // (`TaskDialogIndirect`) without duplicating embedded `.rsrc` on `--bin`.
    if let Ok(target) = std::env::var("TARGET") {
        if target.contains("windows-msvc") {
            println!("cargo:rustc-link-arg=/MANIFEST");
            println!(
                "cargo:rustc-link-arg=/MANIFESTDEPENDENCY:type='win32' name='Microsoft.Windows.Common-Controls' version='6.0.0.0' processorArchitecture='*' publicKeyToken='6595b64144ccf1df' language='*'"
            );
        }
    }
}
