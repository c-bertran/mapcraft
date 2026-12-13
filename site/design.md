# Mapcraft

## System

Use the desktop editor’s visual language on both language routes. The home page pairs the download with a concrete example of a zone triggering a message and a sound. Keep the editor directory in the same order as the Starlight sidebar.

## Tokens

`src/styles/tokens.css` mirrors the light and dark palettes in `app/src/ui/tokens.css`. Keep both theme blocks in sync when the app changes. Use `--accent` with `--on-accent` for the main action and `--link` for text. Editor colours identify icons and sidebar markers alongside readable names.

Use the local IBM Plex Sans files for interface and body text. Reserve JetBrains Mono for code and file names. Starlight controls the system theme and manual preference.

## Layout and controls

Keep the landing page within 76rem. Documentation and download pages use the compact Starlight title and content panels, 26px section headings and a 64ch prose limit. Wrap commands and table cells on small screens.

Use `.mc-primary` for downloads. Keep release links available before hydration and when the API fails. Preserve visible keyboard focus and the built-in search shortcuts.

## Verification

Run `pnpm build:site` and check both languages and themes down to 400px. Use `pnpm preview:site` for Pagefind, which needs the generated index.
