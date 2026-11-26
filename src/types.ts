export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export type TemplateRef =
  | { kind: 'builtin'; id: string }
  | { kind: 'upload'; assetId: string }

export type IconRef =
  | { kind: 'fa'; name: string }
  | { kind: 'lucide'; name: string }
  | { kind: 'upload'; assetId: string }

export type StyleMode = 'stamp' | 'emboss' | 'flat' | 'original'

export interface IconStyle {
  mode: StyleMode
  /** 'auto' derives a tone from the folder colour */
  color: 'auto' | string
  opacity: number // 0..1
  depth: number // 0..1 strength of the stamp / emboss shading
  scale: number // 0.2..2, relative to icon area
  offsetX: number // -1..1, fraction of icon area width
  offsetY: number // -1..1
  rotation: number // degrees
  flipX: boolean
  flipY: boolean
  strokeWidth: number // lucide only
  /** how uploaded raster icons become a single-colour shape */
  maskMode: 'alpha' | 'luminance'
}

export interface IconProject {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  template: TemplateRef
  /** accent colour for builtin templates */
  templateColor: string
  /** colour sampled from an uploaded template, used for 'auto' */
  sampledColor: string | null
  /** icon area in normalized (0..1) template coordinates */
  iconArea: Rect
  icon: IconRef | null
  style: IconStyle
}

export interface Asset {
  id: string
  name: string
  mime: string
  /** data: URL (raster as PNG/JPEG, SVG as sanitized svg+xml) */
  dataUrl: string
  /** intrinsic size */
  width: number
  height: number
  /** sanitized SVG markup for vector uploads */
  svg?: string
}

export type AssetMap = Record<string, Asset>
