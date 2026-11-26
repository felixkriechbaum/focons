import DOMPurify from 'dompurify'
import { loadImage } from '@/export/rasterize'
import { rgbToHex } from '@/render/color'
import type { Asset, Rect } from '@/types'

export const ICON_ACCEPT = '.svg,.png,.jpg,.jpeg,.webp,.gif,.ico,.bmp,image/*'
export const TEMPLATE_ACCEPT = '.svg,.png,.jpg,.jpeg,.webp,image/svg+xml,image/png,image/jpeg,image/webp'
const MAX_RASTER = 1024

export const newId = () =>
  crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)

export interface UploadResult {
  asset: Asset
  /** true when the image has no transparency (e.g. JPEG) */
  opaque: boolean
}

export async function readUpload(file: File): Promise<UploadResult> {
  const id = newId()
  const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)
  if (isSvg) return { asset: await readSvg(file, id), opaque: false }
  return readRaster(file, id)
}

/** Sanitizes an SVG, normalizes it to a viewBox-only root and namespaces its ids. */
async function readSvg(file: File, id: string): Promise<Asset> {
  const text = await file.text()
  const clean = DOMPurify.sanitize(text, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ['foreignObject', 'script', 'style'],
  })
  const doc = new DOMParser().parseFromString(clean, 'image/svg+xml')
  const root = doc.documentElement
  if (!root || root.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) {
    throw new Error('Ungültige SVG-Datei')
  }
  let vb = (root.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number)
  if (vb.length !== 4 || vb.some((n) => !Number.isFinite(n)) || vb[2] <= 0 || vb[3] <= 0) {
    const w = parseFloat(root.getAttribute('width') ?? '') || 100
    const h = parseFloat(root.getAttribute('height') ?? '') || 100
    vb = [0, 0, w, h]
    root.setAttribute('viewBox', vb.join(' '))
  }
  for (const a of ['width', 'height', 'x', 'y', 'style', 'class']) root.removeAttribute(a)
  root.setAttribute('xmlns', 'http://www.w3.org/2000/svg')

  // Namespace ids so several uploaded SVGs (and inline previews) never collide.
  const prefix = `u${id.slice(0, 8)}-`
  let svg = new XMLSerializer().serializeToString(root)
  const ids = [...doc.querySelectorAll('[id]')].map((el) => el.id)
  for (const old of ids) {
    const esc = old.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    svg = svg
      .replace(new RegExp(`id="${esc}"`, 'g'), `id="${prefix}${old}"`)
      .replace(new RegExp(`url\\(#${esc}\\)`, 'g'), `url(#${prefix}${old})`)
      .replace(new RegExp(`href="#${esc}"`, 'g'), `href="#${prefix}${old}"`)
  }
  svg = svg.replace(/^<\?xml[^>]*>/, '').trim()
  return {
    id,
    name: file.name,
    mime: 'image/svg+xml',
    svg,
    dataUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
    width: vb[2],
    height: vb[3],
  }
}

/** Decodes any browser-supported raster (incl. .ico) and re-encodes it as PNG. */
async function readRaster(file: File, id: string): Promise<UploadResult> {
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImage(url)
    let w = img.naturalWidth || 256
    let h = img.naturalHeight || 256
    const k = Math.min(1, MAX_RASTER / Math.max(w, h))
    w = Math.max(1, Math.round(w * k))
    h = Math.max(1, Math.round(h * k))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(img, 0, 0, w, h)
    const data = ctx.getImageData(0, 0, w, h).data
    let opaque = true
    for (let i = 3; i < data.length; i += 4 * 7) {
      if (data[i] < 250) {
        opaque = false
        break
      }
    }
    return {
      asset: { id, name: file.name, mime: 'image/png', dataUrl: canvas.toDataURL('image/png'), width: w, height: h },
      opaque,
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Average colour of the opaque pixels inside `area` of a template drawn at 256×256 (contain-fit). */
export async function sampleColor(asset: Asset, area: Rect): Promise<string | null> {
  const img = await loadImage(asset.dataUrl)
  const S = 256
  const canvas = document.createElement('canvas')
  canvas.width = S
  canvas.height = S
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const k = Math.min(S / asset.width, S / asset.height)
  const dw = asset.width * k
  const dh = asset.height * k
  ctx.drawImage(img, (S - dw) / 2, (S - dh) / 2, dw, dh)
  const x = Math.max(0, Math.floor(area.x * S))
  const y = Math.max(0, Math.floor(area.y * S))
  const w = Math.max(1, Math.min(S - x, Math.round(area.w * S)))
  const h = Math.max(1, Math.min(S - y, Math.round(area.h * S)))
  const d = ctx.getImageData(x, y, w, h).data
  let r = 0, g = 0, b = 0, n = 0
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 200) continue
    r += d[i]; g += d[i + 1]; b += d[i + 2]; n++
  }
  return n ? rgbToHex(r / n, g / n, b / n) : null
}
