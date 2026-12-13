# Freckle

A personal music app for finding new releases, building a library, and listening
without distractions.

Freckle combines a React and TypeScript interface with Tauri. It uses SQLite
to keep liked songs and playlists close to the user, while Supabase handles
accounts and shared listening rooms.

## Built with

- React 19 and TypeScript
- Vite and Tailwind CSS
- Tauri 2 and Rust
- Zustand
- Supabase
- SQLite

## Get started

You'll need Node.js, pnpm, Rust, and the Tauri system dependencies for your
platform. Android builds also require an Android development environment.

Install the dependencies:

```sh
pnpm install
```

Create a `.env` file in the project root and add your Supabase project details:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_KEY=your-supabase-anon-key
```

Use the public project URL and anon key. Keep service-role keys and other secrets
out of the app and the repository.

Your Supabase project will also need the tables, realtime setup, and SQL
functions used by accounts, the library, profiles, and Echo rooms.

## Run locally

Start the desktop app:

```sh
pnpm tauri dev
```

To work only on the web interface:

```sh
pnpm dev
```

The web interface is available at `http://localhost:1420`.

## Create a build

Build the frontend:

```sh
pnpm build
```

Package the desktop app:

```sh
pnpm tauri build
```

For Android:

```sh
pnpm tauri android dev
pnpm tauri android build
```

## Project layout

- `src/app` - app entry point and main shell
- `src/features` - authentication, discovery, Echo, library, player, and profile
- `src/components` - shared UI and layout components
- `src/lib`, `src/hooks`, `src/types`, `src/styles` - shared helpers and types
- `src-tauri` - Tauri setup and Rust backend
- `plugins/tauri-plugin-player` - native playback plugin
