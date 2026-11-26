import { FA_ICONS, LUCIDE_ICONS } from '@/icons/sources'
import { getTemplate } from '@/templates'
import type { AssetMap, IconProject, IconRef, IconStyle } from '@/types'
import { stampColorFor } from './color'

export const CANVAS = 256

const HEX = /^#[0-9a-f]{3}([0-9a-f]{3})?$/i
export const safeColor = (c: string | null | undefined, fallback = '#000000') =>
  c && HEX.test(c) ? c : fallback

const escAttr = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

interface IconMarkup {
  w: number
  h: number
  markup: string
}

/** Produces icon markup in its own w×h coordinate space. */
export function iconMarkup(ref: IconRef, assets: AssetMap, style: IconStyle, color: string): IconMarkup | null {
  if (ref.kind === 'fa') {
    const def = FA_ICONS[ref.name]
    if (!def) return null
    const [w, h, , , path] = def.icon
    const paths = Array.isArray(path) ? path : [path]
    return { w, h, markup: paths.map((d) => `<path fill="${color}" d="${d}"/>`).join('') }
  }
  if (ref.kind === 'lucide') {
    const node = LUCIDE_ICONS[ref.name]
    if (!node) return null
    const children = node
      .map(([tag, attrs]) => {
        const a = Object.entries(attrs)
          .map(([k, v]) => `${k}="${escAttr(String(v))}"`)
          .join(' ')
        return `<${tag} ${a}/>`
      })
      .join('')
    return {
      w: 24,
      h: 24,
      markup: `<g fill="none" stroke="${color}" stroke-width="${style.strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${children}</g>`,
    }
  }
  const asset = assets[ref.assetId]
  if (!asset) return null
  if (asset.svg) {
    return {
      w: asset.width,
      h: asset.height,
      markup: asset.svg.replace(/^<svg\b/, `<svg width="${asset.width}" height="${asset.height}"`),
    }
  }
  return {
    w: asset.width,
    h: asset.height,
    markup: `<image href="${asset.dataUrl}" width="${asset.width}" height="${asset.height}"/>`,
  }
}

/** Builds the effect filter. Every mode first turns the icon into a single-colour shape ("col"). */
function filterDef(fid: string, style: IconStyle, color: string, isUpload: boolean): string {
  const d = 1 + 3 * style.depth // offset in 256-space
  const shade = (0.5 * style.depth).toFixed(3)
  const light = (0.55 * style.depth).toFixed(3)
  const blur = (0.6 + 1.2 * style.depth).toFixed(2)

  if (style.mode === 'original' && isUpload) return ''

  // Source alpha: either the real alpha channel, or (1 - luminance) for images without transparency.
  const alphaSrc =
    isUpload && style.maskMode === 'luminance'
      ? `<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -0.2126 -0.7152 -0.0722 1 0" result="a"/>`
      : `<feOffset in="SourceAlpha" dx="0" dy="0" result="a"/>`
  const colorize = `${alphaSrc}<feFlood flood-color="${color}"/><feComposite in2="a" operator="in" result="col"/>`

  let body = ''
  // depth 0 = perfectly flat print in the stamp colour (the GNOME look)
  if (style.mode === 'flat' || style.mode === 'original' || style.depth <= 0.001) {
    body = `${colorize}`
  } else if (style.mode === 'stamp') {
    // Recessed: shadow along the inner top edge, light rim below the shape.
    body = `${colorize}
<feComponentTransfer in="a" result="inv"><feFuncA type="table" tableValues="1 0"/></feComponentTransfer>
<feOffset in="inv" dy="${d}" result="invOff"/>
<feGaussianBlur in="invOff" stdDeviation="${blur}" result="invBlur"/>
<feComposite in="invBlur" in2="a" operator="in" result="innerMask"/>
<feFlood flood-color="#000" flood-opacity="${shade}"/>
<feComposite in2="innerMask" operator="in" result="inner"/>
<feOffset in="a" dy="${(d * 0.6).toFixed(2)}" result="aOff"/>
<feComposite in="aOff" in2="a" operator="out" result="rimMask"/>
<feFlood flood-color="#fff" flood-opacity="${light}"/>
<feComposite in2="rimMask" operator="in" result="rim"/>
<feMerge><feMergeNode in="rim"/><feMergeNode in="col"/><feMergeNode in="inner"/></feMerge>`
  } else {
    // Raised: light inner top edge, dark inner bottom edge, soft drop shadow.
    body = `${colorize}
<feComponentTransfer in="a" result="inv"><feFuncA type="table" tableValues="1 0"/></feComponentTransfer>
<feOffset in="inv" dy="${d}" result="i1"/><feGaussianBlur in="i1" stdDeviation="${blur}" result="i1b"/>
<feComposite in="i1b" in2="a" operator="in" result="hiMask"/>
<feFlood flood-color="#fff" flood-opacity="${light}"/><feComposite in2="hiMask" operator="in" result="hi"/>
<feOffset in="inv" dy="${-d}" result="i2"/><feGaussianBlur in="i2" stdDeviation="${blur}" result="i2b"/>
<feComposite in="i2b" in2="a" operator="in" result="loMask"/>
<feFlood flood-color="#000" flood-opacity="${shade}"/><feComposite in2="loMask" operator="in" result="lo"/>
<feOffset in="a" dy="${d}" result="dropOff"/><feGaussianBlur in="dropOff" stdDeviation="${(d * 0.8).toFixed(2)}" result="dropBlur"/>
<feFlood flood-color="#000" flood-opacity="${shade}"/><feComposite in2="dropBlur" operator="in" result="drop"/>
<feMerge><feMergeNode in="drop"/><feMergeNode in="col"/><feMergeNode in="hi"/><feMergeNode in="lo"/></feMerge>`
  }
  return `<filter id="${fid}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">${body}</filter>`
}

export interface RenderOptions {
  /** output width/height attribute in px */
  size?: number
  /** prefix for ids so several inline SVGs can live in one document */
  idPrefix?: string
  /** draw the icon area outline (editor only) */
  showArea?: boolean
}

/** Resolved surface colour of the template (for 'auto'). */
export function faceColor(project: IconProject): string {
  if (project.template.kind === 'builtin') {
    const t = getTemplate(project.template.id)
    return t.render(safeColor(project.templateColor, t.defaultColor), (n) => n).face
  }
  return safeColor(project.sampledColor, '#9aa4b2')
}

export function autoColor(project: IconProject): string {
  if (project.template.kind === 'builtin') {
    const t = getTemplate(project.template.id)
    const out = t.render(safeColor(project.templateColor, t.defaultColor), (n) => n)
    return out.stamp ?? stampColorFor(out.face)
  }
  return stampColorFor(faceColor(project))
}

export function resolvedIconColor(project: IconProject): string {
  return project.style.color === 'auto' ? autoColor(project) : safeColor(project.style.color)
}

export function renderSvg(project: IconProject, assets: AssetMap, opts: RenderOptions = {}): string {
  const size = opts.size ?? CANVAS
  const p = opts.idPrefix ?? 'fc'
  const id = (n: string) => `${p}-${n}`
  const parts: string[] = []
  const defs: string[] = []

  // 1. template
  if (project.template.kind === 'builtin') {
    const t = getTemplate(project.template.id)
    parts.push(t.render(safeColor(project.templateColor, t.defaultColor), id).markup)
  } else {
    const a = assets[project.template.assetId]
    if (a?.svg) {
      parts.push(a.svg.replace(/^<svg\b/, `<svg width="${CANVAS}" height="${CANVAS}" preserveAspectRatio="xMidYMid meet"`))
    } else if (a) {
      parts.push(`<image href="${a.dataUrl}" width="${CANVAS}" height="${CANVAS}" preserveAspectRatio="xMidYMid meet"/>`)
    }
  }

  // 2. icon
  const area = project.iconArea
  if (project.icon) {
    const s = project.style
    const color = resolvedIconColor(project)
    const icon = iconMarkup(project.icon, assets, s, color)
    if (icon) {
      const isUpload = project.icon.kind === 'upload'
      const box = Math.min(area.w, area.h) * CANVAS * s.scale
      const k = box / Math.max(icon.w, icon.h)
      const cx = (area.x + area.w / 2 + s.offsetX * area.w) * CANVAS
      const cy = (area.y + area.h / 2 + s.offsetY * area.h) * CANVAS
      const tf = [
        `translate(${r(cx)} ${r(cy)})`,
        s.rotation ? `rotate(${r(s.rotation)})` : '',
        `scale(${r(k * (s.flipX ? -1 : 1))} ${r(k * (s.flipY ? -1 : 1))})`,
        `translate(${r(-icon.w / 2)} ${r(-icon.h / 2)})`,
      ]
        .filter(Boolean)
        .join(' ')
      const f = filterDef(id('fx'), s, color, isUpload)
      if (f) defs.push(f)
      parts.push(
        `<g${f ? ` filter="url(#${id('fx')})"` : ''} opacity="${r(s.opacity)}"><g transform="${tf}">${icon.markup}</g></g>`,
      )
    }
  }

  if (opts.showArea) {
    parts.push(
      `<rect x="${r(area.x * CANVAS)}" y="${r(area.y * CANVAS)}" width="${r(area.w * CANVAS)}" height="${r(area.h * CANVAS)}" fill="none" stroke="#ff2d7a" stroke-width="1.5" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`,
    )
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${size}" height="${size}" viewBox="0 0 ${CANVAS} ${CANVAS}">${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${parts.join('')}</svg>`
}

function r(n: number) {
  return Math.round(n * 1000) / 1000
}
