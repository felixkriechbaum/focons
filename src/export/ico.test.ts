import { describe, expect, it } from 'vitest'
import { encodeIcns } from './icns'
import { encodeIco } from './ico'

const fakePng = (n: number) => new Uint8Array(n).fill(7)

describe('encodeIco', () => {
  it('writes a valid ICONDIR with sorted entries and offsets', () => {
    const ico = encodeIco([
      { size: 256, png: fakePng(30) },
      { size: 16, png: fakePng(10) },
    ])
    const dv = new DataView(ico.buffer)
    expect(dv.getUint16(0, true)).toBe(0)
    expect(dv.getUint16(2, true)).toBe(1)
    expect(dv.getUint16(4, true)).toBe(2)
    // first entry: 16px
    expect(ico[6]).toBe(16)
    expect(dv.getUint32(6 + 8, true)).toBe(10)
    expect(dv.getUint32(6 + 12, true)).toBe(6 + 32)
    // second entry: 256px is stored as 0
    expect(ico[22]).toBe(0)
    expect(dv.getUint32(22 + 12, true)).toBe(6 + 32 + 10)
    expect(ico.length).toBe(6 + 32 + 40)
  })
})

describe('encodeIcns', () => {
  it('writes magic, total length and typed chunks', () => {
    const icns = encodeIcns([
      { size: 16, png: fakePng(5) },
      { size: 32, png: fakePng(6) },
    ])
    const dv = new DataView(icns.buffer)
    const type = (at: number) => String.fromCharCode(...icns.slice(at, at + 4))
    expect(type(0)).toBe('icns')
    expect(dv.getUint32(4)).toBe(icns.length)
    expect(type(8)).toBe('icp4')
    expect(dv.getUint32(12)).toBe(13)
    expect(type(21)).toBe('icp5')
    // 32px is also used for ic11 (16@2x)
    expect(icns.length).toBe(8 + 13 + 14 + 14)
  })
})
