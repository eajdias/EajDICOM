#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::Path;

fn main() {
    let args: Vec<String> = std::env::args().collect();

    // The desktop binary doubles as the CLI. There are two ways an
    // invocation asks for CLI behaviour:
    //
    //  1. The binary was invoked under the `eajdicom-cli` name (via symlink
    //     on Unix or console shim on Windows).
    //  2. The binary was invoked under its own name but the first
    //     argument is a known CLI verb (e.g. `eajdicom scu echo ...`).
    //
    // Anything else — including a bare double-click launch — starts the
    // Tauri desktop app.
    let invoked_as_cli = Path::new(&args[0])
        .file_name()
        .map(|name| name.to_string_lossy().starts_with("eajdicom-cli"))
        .unwrap_or(false);

    if invoked_as_cli
        || args
            .get(1)
            .is_some_and(|verb| eajdicom_lib::cli::is_cli_verb(verb))
    {
        std::process::exit(eajdicom_lib::cli::run(args));
    }

    eajdicom_lib::run();
}
