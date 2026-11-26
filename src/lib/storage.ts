import { createStore, del, entries, get, set } from 'idb-keyval'
import type { Asset, IconProject } from '@/types'

export interface SavedProject {
  project: IconProject
  /** PNG data URL, 128px */
  thumbnail: string
}

const projects = createStore('focons-projects', 'kv')
const assets = createStore('focons-assets', 'kv')
const meta = createStore('focons-meta', 'kv')

export async function listProjects(): Promise<SavedProject[]> {
  try {
    const all = await entries<string, SavedProject>(projects)
    return all.map(([, v]) => v).sort((a, b) => b.project.updatedAt - a.project.updatedAt)
  } catch {
    return []
  }
}

export async function saveProject(p: SavedProject, used: Asset[]) {
  await Promise.all(used.map((a) => set(a.id, a, assets)))
  await set(p.project.id, p, projects)
}

export async function deleteProject(id: string) {
  await del(id, projects)
}

export async function loadAssets(ids: string[]): Promise<Asset[]> {
  const res = await Promise.all(ids.map((id) => get<Asset>(id, assets).catch(() => undefined)))
  return res.filter((a): a is Asset => !!a)
}

export interface Draft {
  project: IconProject
  assets: Asset[]
}

export async function saveDraft(d: Draft) {
  try {
    await set('draft', JSON.parse(JSON.stringify(d)), meta)
  } catch {
    /* storage unavailable (private mode) – ignore */
  }
}

export async function loadDraft(): Promise<Draft | undefined> {
  try {
    return await get<Draft>('draft', meta)
  } catch {
    return undefined
  }
}

/** Removes stored assets no saved project references any more. */
export async function collectGarbage(keep: string[] = []) {
  try {
    const used = new Set(keep)
    for (const { project: p } of await listProjects()) {
      if (p.template.kind === 'upload') used.add(p.template.assetId)
      if (p.icon?.kind === 'upload') used.add(p.icon.assetId)
    }
    const all = await entries<string, Asset>(assets)
    await Promise.all(all.filter(([id]) => !used.has(id)).map(([id]) => del(id, assets)))
  } catch {
    /* ignore */
  }
}

export interface ProjectFile {
  focons: 1
  project: IconProject
  assets: Asset[]
}
