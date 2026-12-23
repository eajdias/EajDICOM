//! `eajdicom-cli` — standalone console front-end for the EajDICOM CLI.
//!
//! The command surface itself lives in the library crate
//! (`eajdicom_lib::cli`) so that the desktop binary and this shim share
//! one implementation. The desktop binary dispatches into the same
//! `cli::run` when it is invoked under the `eajdicom-cli` symlink the
//! Settings → Command Line page installs; this crate exists so that:
//!
//! - Windows has a true console-subsystem binary (the desktop binary is
//!   a windows-subsystem app and cannot write to the invoking shell), and
//! - `cargo run -p eajdicom-cli ...` and the `tests/cli.rs` end-to-end
//!   tests have a binary to drive.

fn main() {
    let argv: Vec<String> = std::env::args().collect();
    std::process::exit(eajdicom_lib::cli::run(argv));
}
