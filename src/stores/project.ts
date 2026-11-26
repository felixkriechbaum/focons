import { useDebouncedRefHistory, watchDebounced } from '@vueuse/core'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { loadAssets, loadDraft, saveDraft, saveProject, type SavedProject } from '@/lib/storage'
import { newId, readUpload, sampleColor } from '@/lib/upload'
import { t as translate } from '@/i18n'
import { DEFAULT_UPLOAD_AREA, getTemplate } from '@/templates'
import type { Asset, AssetMap, IconProject, IconStyle, Rect } from '@/types'

export const DEFAULT_STYLE: IconStyle = {
  mode: 'stamp',
  color: 'auto',
  opacity: 1,
  depth: 0,
  scale: 0.55,
  offsetX: 0,
  offsetY: 0,
  rotation: 0,
  flipX: false,
  flipY: false,
  strokeWidth: 2.5,
  maskMode: 'alpha',
}

export function createProject(): IconProject {
  const t = getTemplate('adwaita')
  const now = Date.now()
  return {
    id: newId(),
    name: translate('project.defaultName'),
    createdAt: now,
    updatedAt: now,
    template: { kind: 'builtin', id: t.id },
    templateColor: t.defaultColor,
    sampledColor: null,
    iconArea: { ...t.iconArea },
    icon: { kind: 'lucide', name: 'image' },
    style: { ...DEFAULT_STYLE },
  }
}

export const useProjectStore = defineStore('project', () => {
  const project = ref<IconProject>(createProject())
  const assets = ref<AssetMap>({})
  const ready = ref(false)

  const history = useDebouncedRefHistory(project, { deep: true, debounce: 350, capacity: 80 })

  const usedAssets = computed<Asset[]>(() => {
    const ids = new Set<string>()
    const p = project.value
    if (p.template.kind === 'upload') ids.add(p.template.assetId)
    if (p.icon?.kind === 'upload') ids.add(p.icon.assetId)
    return [...ids].map((id) => assets.value[id]).filter(Boolean)
  })

  /** Upload assets the user added this session (offered again in the upload tabs). */
  const recentUploads = ref<{ templates: string[]; icons: string[] }>({ templates: [], icons: [] })

  async function init() {
    const draft = await loadDraft()
    if (draft?.project) {
      for (const a of draft.assets ?? []) assets.value[a.id] = a
      project.value = { ...createProject(), ...draft.project, style: { ...DEFAULT_STYLE, ...draft.project.style } }
      history.clear()
    }
    ready.value = true
    watchDebounced(
      [project, usedAssets],
      () => saveDraft({ project: project.value, assets: usedAssets.value }),
      { deep: true, debounce: 600 },
    )
  }

  function addAsset(a: Asset) {
    assets.value[a.id] = a
  }

  // ---- template ----
  function setBuiltinTemplate(id: string) {
    const t = getTemplate(id)
    const p = project.value
    const wasBuiltin = p.template.kind === 'builtin'
    const prevDefault = wasBuiltin ? getTemplate((p.template as { id: string }).id).defaultColor : null
    p.template = { kind: 'builtin', id }
    // keep a custom colour, but follow the template default if the user never changed it
    if (!wasBuiltin || p.templateColor === prevDefault) p.templateColor = t.defaultColor
    p.iconArea = { ...t.iconArea }
  }

  async function uploadTemplate(file: File) {
    const { asset } = await readUpload(file)
    addAsset(asset)
    recentUploads.value.templates.unshift(asset.id)
    await useUploadedTemplate(asset.id)
  }

  async function useUploadedTemplate(assetId: string) {
    const p = project.value
    p.template = { kind: 'upload', assetId }
    p.iconArea = { ...DEFAULT_UPLOAD_AREA }
    await resample()
  }

  async function resample() {
    const p = project.value
    if (p.template.kind !== 'upload') return
    const a = assets.value[p.template.assetId]
    if (a) p.sampledColor = await sampleColor(a, p.iconArea).catch(() => null)
  }

  function setArea(r: Rect) {
    project.value.iconArea = r
  }

  function resetArea() {
    const p = project.value
    p.iconArea = p.template.kind === 'builtin' ? { ...getTemplate(p.template.id).iconArea } : { ...DEFAULT_UPLOAD_AREA }
    void resample()
  }

  // ---- icon ----
  async function uploadIcon(file: File) {
    const { asset, opaque } = await readUpload(file)
    addAsset(asset)
    recentUploads.value.icons.unshift(asset.id)
    project.value.icon = { kind: 'upload', assetId: asset.id }
    project.value.style.maskMode = opaque ? 'luminance' : 'alpha'
  }

  function resetStyle() {
    project.value.style = { ...DEFAULT_STYLE }
  }

  // ---- projects ----
  function newProject() {
    project.value = createProject()
    history.clear()
  }

  async function openSaved(saved: SavedProject) {
    const p = saved.project
    const ids = [p.template.kind === 'upload' ? p.template.assetId : null, p.icon?.kind === 'upload' ? p.icon.assetId : null]
    const missing = ids.filter((id): id is string => !!id && !assets.value[id])
    for (const a of await loadAssets(missing)) addAsset(a)
    project.value = JSON.parse(JSON.stringify({ ...p, style: { ...DEFAULT_STYLE, ...p.style } }))
    history.clear()
  }

  async function save(thumbnail: string) {
    project.value.updatedAt = Date.now()
    const snapshot: IconProject = JSON.parse(JSON.stringify(project.value))
    await saveProject({ project: snapshot, thumbnail }, JSON.parse(JSON.stringify(usedAssets.value)))
  }

  function saveAsCopy(suffix: string) {
    const p = project.value
    p.id = newId()
    p.name = `${p.name} (${suffix})`
    p.createdAt = Date.now()
  }

  return {
    project,
    assets,
    ready,
    history,
    usedAssets,
    recentUploads,
    init,
    addAsset,
    setBuiltinTemplate,
    uploadTemplate,
    useUploadedTemplate,
    resample,
    setArea,
    resetArea,
    uploadIcon,
    resetStyle,
    newProject,
    openSaved,
    save,
    saveAsCopy,
  }
})
