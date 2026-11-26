import { strToU8, zipSync } from 'fflate'
import { renderSvg } from '@/render/renderSvg'
import type { AssetMap, IconProject } from '@/types'
import { encodeIcns, ICNS_SIZES } from './icns'
import { encodeIco, ICO_SIZES, type PngEntry } from './ico'
import { blobBytes, svgToPngBlob } from './rasterize'
import { installGuide } from './install'

export const PNG_SIZES = [16, 24, 32, 48, 64, 128, 256, 512, 1024]

export type Format = 'png' | 'svg' | 'ico' | 'icns'

export function fileBase(name: string) {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'folder-icon'
  )
}

export async function renderPng(project: IconProject, assets: AssetMap, size: number): Promise<Uint8Array> {
  const svg = renderSvg(project, assets, { size, idPrefix: `x${size}` })
  return blobBytes(await svgToPngBlob(svg, size))
}

async function renderSet(project: IconProject, assets: AssetMap, sizes: number[]): Promise<Map<number, Uint8Array>> {
  const out = new Map<number, Uint8Array>()
  for (const s of sizes) out.set(s, await renderPng(project, assets, s))
  return out
}

const entries = (m: Map<number, Uint8Array>, sizes: number[]): PngEntry[] =>
  sizes.map((size) => ({ size, png: m.get(size)! }))

export function buildSvg(project: IconProject, assets: AssetMap) {
  return renderSvg(project, assets, { size: 256, idPrefix: 'focons' })
}

export async function buildIco(project: IconProject, assets: AssetMap) {
  return encodeIco(entries(await renderSet(project, assets, ICO_SIZES), ICO_SIZES))
}

export async function buildIcns(project: IconProject, assets: AssetMap) {
  return encodeIcns(entries(await renderSet(project, assets, ICNS_SIZES), ICNS_SIZES))
}

export interface BundleOptions {
  formats: Format[]
  pngSizes: number[]
}

/** Everything in one ZIP: png/<size>.png, icon.svg, icon.ico, icon.icns, INSTALL.md */
export async function buildZip(project: IconProject, assets: AssetMap, opts: BundleOptions): Promise<Uint8Array> {
  const base = fileBase(project.name)
  const need = new Set<number>()
  if (opts.formats.includes('png')) opts.pngSizes.forEach((s) => need.add(s))
  if (opts.formats.includes('ico')) ICO_SIZES.forEach((s) => need.add(s))
  if (opts.formats.includes('icns')) ICNS_SIZES.forEach((s) => need.add(s))
  const pngs = await renderSet(project, assets, [...need].sort((a, b) => a - b))

  const files: Record<string, Uint8Array> = {}
  if (opts.formats.includes('png')) {
    for (const s of opts.pngSizes) files[`${base}/png/${base}-${s}.png`] = pngs.get(s)!
  }
  if (opts.formats.includes('svg')) files[`${base}/${base}.svg`] = strToU8(buildSvg(project, assets))
  if (opts.formats.includes('ico')) files[`${base}/${base}.ico`] = encodeIco(entries(pngs, ICO_SIZES))
  if (opts.formats.includes('icns')) files[`${base}/${base}.icns`] = encodeIcns(entries(pngs, ICNS_SIZES))
  files[`${base}/INSTALL.md`] = strToU8(installGuide(base))
  return zipSync(files, { level: 6 })
}

/** 128px PNG data URL for the "My icons" gallery. */
export async function renderThumbnail(project: IconProject, assets: AssetMap): Promise<string> {
  const png = await renderPng(project, assets, 128)
  return new Promise<string>((res) => {
    const r = new FileReader()
    r.onload = () => res(r.result as string)
    r.readAsDataURL(new Blob([png as BlobPart], { type: 'image/png' }))
  })
}
