export interface PngEntry {
  size: number
  png: Uint8Array
}

/** Windows .ico with PNG-compressed images (supported since Windows Vista). */
export function encodeIco(entries: PngEntry[]): Uint8Array {
  const list = [...entries].sort((a, b) => a.size - b.size)
  const headerSize = 6 + 16 * list.length
  const total = headerSize + list.reduce((n, e) => n + e.png.length, 0)
  const out = new Uint8Array(total)
  const dv = new DataView(out.buffer)
  dv.setUint16(0, 0, true) // reserved
  dv.setUint16(2, 1, true) // type: icon
  dv.setUint16(4, list.length, true)
  let offset = headerSize
  list.forEach((e, i) => {
    const p = 6 + i * 16
    if (e.size > 256) throw new Error('ICO supports at most 256px')
    dv.setUint8(p, e.size === 256 ? 0 : e.size) // width (0 = 256)
    dv.setUint8(p + 1, e.size === 256 ? 0 : e.size) // height
    dv.setUint8(p + 2, 0) // palette colours
    dv.setUint8(p + 3, 0) // reserved
    dv.setUint16(p + 4, 1, true) // colour planes
    dv.setUint16(p + 6, 32, true) // bits per pixel
    dv.setUint32(p + 8, e.png.length, true)
    dv.setUint32(p + 12, offset, true)
    out.set(e.png, offset)
    offset += e.png.length
  })
  return out
}

export const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256]
