# EajDICOM Project Instructions

## Project Overview

EajDICOM is a desktop application built with Tauri 2, combining a Rust backend with a React + TypeScript frontend. It provides a DICOM service tester and integration tool with SCP/SCU operations, peer connectivity, local SOP Instance storage, DICOM file inspection, Modality Worklist (DMWL) management, CLI (`eajdicom-cli`), and MCP (Model Context Protocol) server capabilities.

**Primary Tech Stack:**
- **Desktop Shell**: Tauri 2.11 (Rust + webview)
- **Frontend**: React 19, TypeScript 6, Vite 7
- **Styling**: Tailwind CSS v4 (via `@tailwindcss/vite`)
- **Icons**: lucide-react
- **Backend**: Rust (edition 2021, MSRV 1.89)
- **DICOM Stack**: `dicom-rs` (`dicom-object`, `dicom-core`, `dicom-ul`, `dicom-transfer-syntax-registry`, `dicom-dictionary-std`, `dicom-encoding`)
- **Storage**: SQLite (`rusqlite` bundled) + JSON configuration files

## Build & Run Commands

**Development:**
- `npm run tauri dev` (or `make dev`) — Launch full desktop dev mode with hot reload
- `npm run dev` (or `make web`) — Run frontend dev server only

**Building:**
- `npm run tauri build` (or `make build`) — Build release desktop bundle
- `npm run build` (or `make build-web`) — Type-check and bundle frontend (`tsc -b && vite build`)
- `cargo build --release -p eajdicom-cli` — Build standalone CLI binary

**Quality Gates:**
- `cargo check --workspace` — Rust compile check across `eajdicom` and `eajdicom-cli`
- `npx tsc -b` — Frontend TypeScript check
- `cargo test --workspace` — Run Rust unit, doc, and CLI integration tests
- `cargo clippy --workspace --all-targets -- -D warnings` — Run Rust linter
- `cargo fmt --all` — Format Rust code

## Architecture Overview

**Frontend (`src/`):**
- **Design System (`v5-dense`)**: Dark warm-charcoal & amber (`--canvas: #14130f`, `--accent: #d99a4e`) operational layout in `index.css` — zero literal hex/rgb colors outside CSS tokens, `.v5-table` dense 27px tables, 1px hairlines, 2–4px corners, and `@media print` light palette
- **i18n (`lib/i18n.tsx`)**: Bilingual `pt-BR` (default) and `en` support persisted in `localStorage` (`eajdicom_locale`) with instant topbar `SegToggle`
- `App.tsx` — Root app controller hosting the horizontal `Shell`
- `components/layout/` — `Shell` (42px Topbar + 32px Subbar + 24px fixed Footer), `SectionBar` / `SubBar` (keyboard-accessible ARIA tabs), `Footer`, `GlossarioModal`
- `components/ds/` — Canonical `v5-dense` primitives (`Section`, `Strip`, `KpiCard`, `SegToggle`, `StatusText`, `DataTable`, `SourceNote`)
- `components/` — Form & overlay primitives (`Field`, `Select`, `Pagination`, native `<dialog>` `Modal`)
- `pages/` — Operational views (`Overview`, `Scu`, `Peers`, `Store`, `Inspect`, `Worklist`, `Activity`, `Settings`, `Mcp`, `CommandLine`, `About`)
- `lib/` — Typed Tauri IPC bindings (`api.ts`), section/sub-tab navigation (`navigation.ts`), i18n (`i18n.tsx`), and React hooks

**Backend (`src-tauri/src/`):**
- `main.rs` — Binary entry point; dispatches to `eajdicom_lib::cli` when invoked as `eajdicom-cli` or with a CLI verb, otherwise launches the Tauri GUI
- `lib.rs` — Thin `#[tauri::command]` wrappers and app setup
- `core.rs` & `core/` — Core domain modules (`activity`, `cli_install`, `config`, `dimse`, `error`, `inspect`, `mcp`, `paths`, `peers`, `ports`, `store`, `worklist`)
- `cli/` — Clap CLI implementation shared between the desktop binary and `eajdicom-cli`

**Standalone CLI (`eajdicom-cli/`):**
- Console-subsystem binary shim forwarding `argv` to `eajdicom_lib::cli::run`, required on Windows where the GUI binary uses `windows_subsystem = "windows"`.
