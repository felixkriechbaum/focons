// Minimal sRGB <-> OKLCH conversion (Björn Ottosson's OKLab).
export interface Oklch {
  l: number
  c: number
  h: number
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))

export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '').trim()
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  const n = parseInt(h.slice(0, 6), 16)
  if (Number.isNaN(n)) return [0, 0, 0]
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')
}

const toLin = (c: number) => {
  c /= 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const fromLin = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

export function hexToOklch(hex: string): Oklch {
  const [r, g, b] = hexToRgb(hex).map(toLin) as [number, number, number]
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  const c = Math.hypot(A, B)
  let h = (Math.atan2(B, A) * 180) / Math.PI
  if (h < 0) h += 360
  return { l: L, c, h }
}

function oklchToRgbRaw({ l: L, c, h }: Oklch): [number, number, number] {
  const hr = (h * Math.PI) / 180
  const A = c * Math.cos(hr)
  const B = c * Math.sin(hr)
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

/** Converts to hex, reducing chroma until the colour fits into sRGB. */
export function oklchToHex(col: Oklch): string {
  let c = col.c
  const l = clamp(col.l)
  for (let i = 0; i < 24; i++) {
    const rgb = oklchToRgbRaw({ l, c, h: col.h })
    if (rgb.every((v) => v >= -0.0005 && v <= 1.0005)) {
      return rgbToHex(...(rgb.map((v) => fromLin(clamp(v))) as [number, number, number]))
    }
    c *= 0.9
  }
  const rgb = oklchToRgbRaw({ l, c: 0, h: col.h })
  return rgbToHex(...(rgb.map((v) => fromLin(clamp(v))) as [number, number, number]))
}

/** Shift lightness / scale chroma of a hex colour in OKLCH space. */
export function adjust(hex: string, dl: number, cScale = 1, dh = 0): string {
  const o = hexToOklch(hex)
  return oklchToHex({ l: o.l + dl, c: o.c * cScale, h: (o.h + dh + 360) % 360 })
}

export function luminance(hex: string): number {
  return hexToOklch(hex).l
}

/** Colour for a stamped icon sitting on a surface of `face` colour. */
export function stampColorFor(face: string): string {
  const o = hexToOklch(face)
  // Light surfaces get a clearly darker, slightly more saturated tone; dark surfaces a lighter one.
  if (o.l > 0.45) return oklchToHex({ l: o.l - 0.2, c: Math.max(o.c * 1.35, o.c + 0.02), h: o.h })
  return oklchToHex({ l: o.l + 0.16, c: o.c * 0.9, h: o.h })
}
