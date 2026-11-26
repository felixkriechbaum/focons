# focons

**Create custom folder icons for Linux, Windows and macOS – right in your browser.**

The name is a blend of **fo**lder and i**cons** – which is exactly what the app does: it puts icons on folders.

Pick a folder template, "stamp" an icon onto it, export. Works with GNOME Files (Nautilus), Nemo, Caja, KDE Dolphin, Windows Explorer and macOS Finder. Everything runs locally in your browser – nothing is uploaded.

👉 **Live:** https://felixkriechbaum.github.io/focons/

🌍 **Available in English, German and Spanish.** The app picks your browser language automatically; switch any time with EN / DE / ES in the top bar.

![Step 2: choose and customize an icon](docs/screenshots/2-icon.png)

## Features

- **5 folder templates** in the style of Adwaita (GNOME), Breeze (KDE), macOS, Windows 11 and Minimal – freely colorable
- **Custom templates**: upload your own (SVG, PNG, JPEG, WebP) and define the icon area with the mouse
- **200 icons**: 100 × Font Awesome Free, 100 × Lucide, searchable in English, German and Spanish
- **Custom icons**: upload SVG, PNG, JPEG or ICO
- **Effects**: stamped (like GNOME), raised, flat or original colors; color derived automatically from the folder or picked freely
- Size, position (also via drag & drop), rotation, flipping, opacity, depth, stroke width
- **Export**: PNG (16–1024 px), SVG, ICO (Windows), ICNS (macOS) or everything as a ZIP including install instructions
- **Save in the browser** (IndexedDB) to keep editing later; export/import projects as files
- The interface takes on the color of the folder you are building
- Undo/redo (Ctrl+Z / Ctrl+Shift+Z), light and dark mode, three languages (EN / DE / ES)

## How-to

### 1. Choose a folder

Pick a style and a color – or upload your own folder graphic. For custom folders a pink frame appears in the preview: move it to where the icon should go and drag its corner to resize it.

The name under the folder is editable – click it to rename your folder. It is also used as the file name when you export.

![Step 1: choose a folder template](docs/screenshots/1-ordner.png)

### 2. Choose and customize an icon

Pick an icon in the **Font Awesome** or **Lucide** tab (search for e.g. "music", "code", "games") or upload a file in the **Upload** tab. Then set the effect, icon color, size, position and rotation. You can also drag the icon around directly in the preview.

The strip below the preview shows the icon at its real sizes (16–64 px) on a light and a dark background.

![Dark mode with macOS style and a raised icon](docs/screenshots/4-dark.png)

### 3. Export or save

Download the format you need – or everything as a ZIP. **Save in browser** stores the project under **My icons** so you can continue editing it any time.

![Step 3: export](docs/screenshots/3-export.png)

### 4. Apply the icon in your file manager

| File manager | File | How |
| --- | --- | --- |
| **GNOME Files / Nemo / Caja** | `.svg` or `.png` | Right-click → Properties → click the icon (Nemo/Caja), or via terminal:<br>`gio set "/path/to/folder" metadata::custom-icon "file:///path/to/icon.svg"` |
| **KDE Dolphin** | `.svg` or `.png` | Right-click → Properties → click the icon → choose file |
| **Windows Explorer** | `.ico` | Right-click → Properties → Customize → "Change Icon…" |
| **macOS Finder** | `.icns` or `.png` | Open the icon in Preview → ⌘A, ⌘C → select the folder → ⌘I → click the small icon top left → ⌘V |

Tip: keep your icons in a fixed location (e.g. `~/.local/share/icons/custom/`), since the file manager only references the file. The same instructions are included as `INSTALL.md` in the ZIP export.

## Development

Requires [Bun](https://bun.sh) (or Node + npm).

```sh
bun install
bun dev          # dev server at http://localhost:5173
bun run test     # unit tests (ICO/ICNS encoders)
bun run build    # static build into dist/
```

`bun run gen:icons` regenerates `src/icons/sources.ts` (explicit imports so only the 2 × 100 icons end up in the bundle) from `src/icons/catalog.ts`, as well as the favicon.

### Architecture

- **Vue 3 + Vite + TypeScript**, Tailwind CSS 4, shadcn-vue, Pinia, Schibsted Grotesk (self-hosted)
- `src/i18n/` – translations (`en.ts` is the source of truth; `de.ts` and `es.ts` are type-checked against it)
- `src/render/renderSvg.ts` – pure function project → SVG. The preview and all exports use the same output (WYSIWYG).
- `src/templates/` – original, parameterized folder drawings (no copied theme assets)
- `src/export/` – rasterization via canvas, custom ICO/ICNS encoders, ZIP via fflate
- `src/lib/upload.ts` – SVG uploads are sanitized with DOMPurify, raster images (incl. `.ico`) normalized to PNG
- `src/lib/storage.ts` – projects and uploads in IndexedDB

### Deployment

Every push to `main` is tested, built and published to GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`). The build uses relative paths (`base: './'`), so it works under any sub-path.

### Adding a language

Copy `src/i18n/en.ts` to a new file, translate the values, register it in `src/i18n/index.ts` and add search keywords to `src/icons/catalog.ts`.

## Licenses

Icons: [Font Awesome Free](https://fontawesome.com/license/free) (CC BY 4.0) · [Lucide](https://lucide.dev/license) (ISC)
