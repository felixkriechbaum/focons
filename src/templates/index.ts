import { adjust } from '@/render/color'
import type { Rect } from '@/types'

export interface TemplateRender {
  /** SVG markup in a 256×256 coordinate space */
  markup: string
  /** colour of the surface the icon sits on (used for 'auto' stamp colour) */
  face: string
  /** optional hand-tuned stamp colour; otherwise derived from `face` */
  stamp?: string
}

export interface FolderTemplate {
  id: string
  name: string
  hint: string
  defaultColor: string
  iconArea: Rect
  /** `id` creates document-unique ids for gradients etc. */
  render: (accent: string, id: (name: string) => string) => TemplateRender
}

export const COLOR_PRESETS: { name: string; value: string }[] = [
  { name: 'Blau', value: '#3584e4' },
  { name: 'Himmel', value: '#5fb0ee' },
  { name: 'Türkis', value: '#2190a4' },
  { name: 'Grün', value: '#3a944a' },
  { name: 'Gelb', value: '#f6bf2e' },
  { name: 'Orange', value: '#ed7a2a' },
  { name: 'Rot', value: '#e62d42' },
  { name: 'Pink', value: '#d56199' },
  { name: 'Lila', value: '#9141ac' },
  { name: 'Schiefer', value: '#6f8396' },
  { name: 'Braun', value: '#986a44' },
  { name: 'Grau', value: '#77767b' },
  { name: 'Dunkel', value: '#3d3846' },
]

/**
 * GNOME / Adwaita inspired (proportions measured from a GNOME 4x Files screenshot):
 * almost square, narrow tab, the pale front panel has its own step (low on the left,
 * high on the right) so the back only peeks out as a thin strip; flat icon in back colour.
 */
const adwaita: FolderTemplate = {
  id: 'adwaita',
  name: 'Adwaita-Stil',
  hint: 'GNOME Files, Nemo, Caja',
  defaultColor: '#3584e4',
  iconArea: { x: 0.213, y: 0.318, w: 0.575, h: 0.575 },
  render(accent) {
    const back = accent
    const front = adjust(accent, 0.18, 0.43, -6)
    const edge = adjust(accent, -0.04, 0.67)
    return {
      face: front,
      stamp: back,
      markup: `
<path fill="${back}" d="M34 13H81Q94 13 95.5 21L104 34Q107 41 115 41H222A18 18 0 0 1 240 59V225A18 18 0 0 1 222 243H34A18 18 0 0 1 16 225V31A18 18 0 0 1 34 13Z"/>
<rect x="16" y="100" width="224" height="143" rx="18" fill="${edge}"/>
<path fill="${front}" d="M16 88A13 13 0 0 1 29 75H94Q100 75 103 71L111 61Q114 57 121 57H222A18 18 0 0 1 240 75V220A18 18 0 0 1 222 238H34A18 18 0 0 1 16 220Z"/>`,
    }
  },
}

/** KDE / Breeze inspired: flat accent front, darker back, paper sheet peeking out. */
const breeze: FolderTemplate = {
  id: 'breeze',
  name: 'Breeze-Stil',
  hint: 'KDE Dolphin',
  defaultColor: '#3daee9',
  iconArea: { x: 0.26, y: 0.34, w: 0.48, h: 0.48 },
  render(accent) {
    const back = adjust(accent, -0.12, 0.95)
    const top = adjust(accent, 0.1, 0.8)
    return {
      face: accent,
      markup: `
<path fill="${back}" d="M22 40H94L110 56H234A6 6 0 0 1 240 62V210A6 6 0 0 1 234 216H22A6 6 0 0 1 16 210V46A6 6 0 0 1 22 40Z"/>
<rect x="28" y="64" width="200" height="40" rx="2" fill="#fcfcfc"/>
<rect x="28" y="64" width="200" height="40" rx="2" fill="${back}" opacity="0.12"/>
<rect x="16" y="80" width="224" height="136" rx="6" fill="${accent}"/>
<rect x="16" y="80" width="224" height="3" fill="${top}"/>`,
    }
  },
}

/** macOS (Big Sur+) inspired: soft blue gradient front with a light rim. */
const macos: FolderTemplate = {
  id: 'macos',
  name: 'macOS-Stil',
  hint: 'Finder',
  defaultColor: '#5fb0ee',
  iconArea: { x: 0.26, y: 0.34, w: 0.48, h: 0.48 },
  render(accent, id) {
    const back = adjust(accent, -0.06, 1.05)
    const frontTop = adjust(accent, 0.07, 0.85)
    const frontBottom = adjust(accent, 0.01, 1)
    const rim = adjust(accent, 0.14, 0.6)
    const g = id('mac-front')
    return {
      face: adjust(accent, 0.04, 0.92),
      stamp: adjust(accent, -0.14, 1.15),
      markup: `
<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="${frontTop}"/><stop offset="1" stop-color="${frontBottom}"/></linearGradient></defs>
<path fill="${back}" d="M30 42H86C94 42 98 45 102 50L108 58H226A14 14 0 0 1 240 72V200A14 14 0 0 1 226 214H30A14 14 0 0 1 16 200V56A14 14 0 0 1 30 42Z"/>
<rect x="16" y="80" width="224" height="136" rx="14" fill="url(#${g})"/>
<rect x="16.75" y="80.75" width="222.5" height="134.5" rx="13.25" fill="none" stroke="${rim}" stroke-width="1.5" opacity="0.8"/>`,
    }
  },
}

/** Windows 11 inspired: yellow folder with paper and gradient front. */
const win11: FolderTemplate = {
  id: 'win11',
  name: 'Windows-Stil',
  hint: 'Windows Explorer',
  defaultColor: '#f6bf2e',
  iconArea: { x: 0.27, y: 0.37, w: 0.46, h: 0.46 },
  render(accent, id) {
    const back = adjust(accent, -0.1, 1.05, -6)
    const frontTop = adjust(accent, 0.06, 0.9, 4)
    const frontBottom = adjust(accent, -0.02, 1.05)
    const g = id('win-front')
    return {
      face: accent,
      markup: `
<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="${frontTop}"/><stop offset="1" stop-color="${frontBottom}"/></linearGradient></defs>
<path fill="${back}" d="M26 38H90C95 38 99 40 102 44L112 58H230A10 10 0 0 1 240 68V206A10 10 0 0 1 230 216H26A10 10 0 0 1 16 206V48A10 10 0 0 1 26 38Z"/>
<rect x="30" y="66" width="196" height="60" rx="4" fill="#ffffff"/>
<rect x="30" y="66" width="196" height="60" rx="4" fill="#000" opacity="0.04"/>
<path fill="url(#${g})" d="M16 96A10 10 0 0 1 26 86H230A10 10 0 0 1 240 96V206A10 10 0 0 1 230 216H26A10 10 0 0 1 16 206Z"/>`,
    }
  },
}

/** Minimal, very round single-tone folder. */
const minimal: FolderTemplate = {
  id: 'minimal',
  name: 'Minimal',
  hint: 'Universell',
  defaultColor: '#9141ac',
  iconArea: { x: 0.25, y: 0.33, w: 0.5, h: 0.5 },
  render(accent) {
    const back = adjust(accent, -0.07)
    return {
      face: accent,
      markup: `
<path fill="${back}" d="M44 36H92C100 36 106 40 110 46L114 52H212A28 28 0 0 1 240 80V188A28 28 0 0 1 212 216H44A28 28 0 0 1 16 188V64A28 28 0 0 1 44 36Z"/>
<rect x="16" y="72" width="224" height="144" rx="28" fill="${accent}"/>`,
    }
  },
}

export const TEMPLATES: FolderTemplate[] = [adwaita, breeze, macos, win11, minimal]

export function getTemplate(id: string): FolderTemplate {
  return TEMPLATES.find((t) => t.id === id) ?? adwaita
}

export const DEFAULT_UPLOAD_AREA: Rect = { x: 0.25, y: 0.33, w: 0.5, h: 0.5 }
