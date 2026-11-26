# focons

**Eigene Ordner-Icons für Linux, Windows und macOS – direkt im Browser.**

Ordner-Vorlage wählen, ein Icon „hineinstempeln“, exportieren. Funktioniert mit GNOME Files (Nautilus), Nemo, Caja, KDE Dolphin, Windows Explorer und macOS Finder. Alles läuft lokal im Browser – es wird nichts hochgeladen.

👉 **Live:** https://felixkriechbaum.github.io/focons/

![Schritt 2: Icon wählen und anpassen](docs/screenshots/2-icon.png)

## Features

- **5 Ordner-Vorlagen** im Stil von Adwaita (GNOME), Breeze (KDE), macOS, Windows 11 und Minimal – frei einfärbbar
- **Eigene Vorlagen** hochladen (SVG, PNG, JPEG, WebP) und den Icon-Bereich per Maus festlegen
- **200 Icons**: 100 × Font Awesome Free, 100 × Lucide, mit Suche (deutsch/englisch)
- **Eigene Icons** hochladen: SVG, PNG, JPEG, ICO
- **Effekte**: gestempelt (wie GNOME), erhaben, flach oder Originalfarben; Farbe automatisch aus dem Ordner abgeleitet oder frei wählbar
- Größe, Position (auch per Drag & Drop), Rotation, Spiegeln, Deckkraft, Tiefe, Linienstärke
- **Export**: PNG (16–1024 px), SVG, ICO (Windows), ICNS (macOS) oder alles als ZIP inkl. Installationsanleitung
- **Speichern im Browser** (IndexedDB) und später weiterbearbeiten, Projekte als Datei exportieren/importieren
- Rückgängig/Wiederholen (Strg+Z / Strg+Umschalt+Z), Hell-/Dunkelmodus

## How-to

### 1. Ordner wählen

Wähle eine Vorlage und eine Farbe – oder lade eine eigene Ordner-Grafik hoch. Bei eigenen Vorlagen erscheint in der Vorschau ein pinker Rahmen: Verschiebe ihn dorthin, wo das Icon sitzen soll, und ziehe an der Ecke, um ihn zu skalieren.

![Schritt 1: Ordner-Vorlage wählen](docs/screenshots/1-ordner.png)

### 2. Icon wählen und anpassen

Wähle im Tab **Font Awesome** oder **Lucide** ein Icon (die Suche versteht z. B. „musik“, „code“, „spiele“) oder lade im Tab **Eigenes** eine Datei hoch. Unter **Anpassen** stellst du Effekt, Farbe, Größe, Position und Rotation ein. Das Icon lässt sich auch direkt in der Vorschau verschieben.

Rechts unten siehst du live, wie das Icon in 16–64 px und in einem hellen/dunklen Dateimanager wirkt.

![Dunkelmodus mit macOS-Vorlage und erhabenem Icon](docs/screenshots/4-dark.png)

### 3. Exportieren oder speichern

Gib dem Icon einen Namen und lade das passende Format herunter – oder alles als ZIP. Mit **Im Browser speichern** landet das Projekt unter **Meine Icons** und kann jederzeit weiterbearbeitet werden.

![Schritt 3: Export](docs/screenshots/3-export.png)

### 4. Icon im Dateimanager setzen

| Dateimanager | Datei | So geht's |
| --- | --- | --- |
| **GNOME Files / Nemo / Caja** | `.svg` oder `.png` | Rechtsklick → Eigenschaften → auf das Icon klicken (Nemo/Caja) oder per Terminal:<br>`gio set "/pfad/zum/Ordner" metadata::custom-icon "file:///pfad/zum/icon.svg"` |
| **KDE Dolphin** | `.svg` oder `.png` | Rechtsklick → Eigenschaften → auf das Icon klicken → Datei wählen |
| **Windows Explorer** | `.ico` | Rechtsklick → Eigenschaften → Anpassen → „Anderes Symbol…“ |
| **macOS Finder** | `.icns` oder `.png` | Icon in Vorschau öffnen → ⌘A, ⌘C → Ordner auswählen → ⌘I → oben links aufs Icon klicken → ⌘V |

Tipp: Leg die Icons an einen festen Ort (z. B. `~/.local/share/icons/custom/`), da der Dateimanager nur auf die Datei verweist. Die gleiche Anleitung steckt auch als `INSTALL.md` im ZIP-Export.

## Entwicklung

Benötigt [Bun](https://bun.sh) (oder Node + npm).

```sh
bun install
bun dev          # Dev-Server auf http://localhost:5173
bun run test     # Unit-Tests (ICO/ICNS-Encoder)
bun run build    # statischer Build nach dist/
```

`bun run gen:icons` erzeugt `src/icons/sources.ts` (explizite Imports, damit nur die 2 × 100 Icons im Bundle landen) aus `src/icons/catalog.ts` sowie das Favicon neu.

### Architektur

- **Vue 3 + Vite + TypeScript**, Tailwind CSS 4, shadcn-vue, Pinia
- `src/render/renderSvg.ts` – reine Funktion Projekt → SVG. Vorschau und alle Exporte nutzen dieselbe Ausgabe (WYSIWYG).
- `src/templates/` – eigene, parametrisierte Ordner-Zeichnungen (keine kopierten Theme-Assets)
- `src/export/` – Rasterisierung per Canvas, eigene ICO-/ICNS-Encoder, ZIP via fflate
- `src/lib/upload.ts` – SVG-Uploads werden mit DOMPurify bereinigt, Rastergrafiken (inkl. `.ico`) als PNG normalisiert
- `src/lib/storage.ts` – Projekte und Uploads in IndexedDB

### Deployment

Jeder Push auf `main` wird per GitHub Actions (`.github/workflows/deploy.yml`) getestet, gebaut und auf GitHub Pages veröffentlicht. Der Build nutzt relative Pfade (`base: './'`) und läuft daher unter jedem Unterpfad.

## Lizenzen

Icons: [Font Awesome Free](https://fontawesome.com/license/free) (CC BY 4.0) · [Lucide](https://lucide.dev/license) (ISC)
