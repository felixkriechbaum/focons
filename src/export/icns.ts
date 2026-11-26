import type { PngEntry } from './ico'

/** OSType → pixel size, PNG payloads (macOS 10.7+). */
export const ICNS_TYPES: [type: string, px: number][] = [
  ['icp4', 16],
  ['icp5', 32],
  ['icp6', 64],
  ['ic07', 128],
  ['ic08', 256],
  ['ic09', 512],
  ['ic10', 1024], // 512@2x
  ['ic11', 32], // 16@2x
  ['ic12', 64], // 32@2x
  ['ic13', 256], // 128@2x
  ['ic14', 512], // 256@2x
]

export const ICNS_SIZES = [...new Set(ICNS_TYPES.map(([, px]) => px))].sort((a, b) => a - b)

export function encodeIcns(entries: PngEntry[]): Uint8Array {
  const bySize = new Map(entries.map((e) => [e.size, e.png]))
  const chunks = ICNS_TYPES.filter(([, px]) => bySize.has(px)).map(([type, px]) => ({ type, data: bySize.get(px)! }))
  const total = 8 + chunks.reduce((n, c) => n + 8 + c.data.length, 0)
  const out = new Uint8Array(total)
  const dv = new DataView(out.buffer)
  const writeType = (at: number, t: string) => {
    for (let i = 0; i < 4; i++) out[at + i] = t.charCodeAt(i)
  }
  writeType(0, 'icns')
  dv.setUint32(4, total, false)
  let p = 8
  for (const c of chunks) {
    writeType(p, c.type)
    dv.setUint32(p + 4, 8 + c.data.length, false)
    out.set(c.data, p + 8)
    p += 8 + c.data.length
  }
  return out
}
