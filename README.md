# Freckle

A personal, local-first music player

## Project structure

- `src/app` contains the frontend entry point and application shell.
- `src/features` groups auth, discovery, library, player, and profile code by feature.
- `src/components` contains shared UI and layout components.
- `src/lib`, `src/hooks`, `src/types`, and `src/styles` hold shared utilities and app infrastructure.
- `src-tauri` contains the Tauri app and Rust backend; `plugins` contains reusable Tauri plugins.
