<script setup lang="ts">
import { ref, watch } from 'vue'
import { Download, Trash2, Upload } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { fileBase, renderThumbnail } from '@/export/bundle'
import { downloadBlob } from '@/export/rasterize'
import { dateLocale, t } from '@/i18n'
import { collectGarbage, deleteProject, listProjects, loadAssets, saveProject, type ProjectFile, type SavedProject } from '@/lib/storage'
import { newId } from '@/lib/upload'
import { useProjectStore } from '@/stores/project'
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
const store = useProjectStore()
const items = ref<SavedProject[]>([])
const error = ref<string | null>(null)
const fileInput = ref<HTMLInputElement>()

async function refresh() {
  items.value = await listProjects()
}
watch(() => ui.galleryOpen, (o) => o && refresh(), { immediate: true })

async function open(s: SavedProject) {
  await store.openSaved(s)
  ui.galleryOpen = false
  ui.step = 2
}

async function remove(s: SavedProject) {
  if (!confirm(t('gallery.confirmDelete', { name: s.project.name }))) return
  await deleteProject(s.project.id)
  await collectGarbage(store.usedAssets.map((a) => a.id))
  await refresh()
}

function assetIds(s: SavedProject) {
  const p = s.project
  return [p.template.kind === 'upload' ? p.template.assetId : null, p.icon?.kind === 'upload' ? p.icon.assetId : null].filter(
    (x): x is string => !!x,
  )
}

async function exportFile(s: SavedProject) {
  const file: ProjectFile = { focons: 1, project: s.project, assets: await loadAssets(assetIds(s)) }
  downloadBlob(new Blob([JSON.stringify(file)], { type: 'application/json' }), `${fileBase(s.project.name)}.focons.json`)
}

async function importFile(e: Event) {
  const el = e.target as HTMLInputElement
  const f = el.files?.[0]
  el.value = ''
  if (!f) return
  error.value = null
  try {
    const data = JSON.parse(await f.text()) as ProjectFile
    if (data?.focons !== 1 || !data.project?.template) throw new Error('invalid')
    const project = { ...data.project, id: newId(), updatedAt: Date.now() }
    const assets = Object.fromEntries((data.assets ?? []).map((a) => [a.id, a]))
    for (const a of data.assets ?? []) store.addAsset(a)
    await saveProject({ project, thumbnail: await renderThumbnail(project, assets) }, data.assets ?? [])
    await refresh()
  } catch {
    error.value = t('gallery.importError')
  }
}

const fmt = (ts: number) => new Date(ts).toLocaleDateString(dateLocale.value, { day: 'numeric', month: 'short', year: 'numeric' })
</script>

<template>
  <Dialog v-model:open="ui.galleryOpen">
    <DialogContent class="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle>{{ t('gallery.title') }}</DialogTitle>
        <DialogDescription>{{ t('gallery.description') }}</DialogDescription>
      </DialogHeader>

      <div>
        <Button variant="outline" size="sm" @click="fileInput?.click()"><Upload /> {{ t('gallery.import') }}</Button>
        <input ref="fileInput" type="file" accept=".json,application/json" class="hidden" @change="importFile" />
      </div>
      <p v-if="error" role="alert" class="text-sm text-destructive">{{ error }}</p>

      <p v-if="!items.length" class="py-10 text-center text-sm text-muted-foreground">{{ t('gallery.empty') }}</p>
      <ul v-else class="grid grid-cols-2 gap-x-2 gap-y-5 sm:grid-cols-4">
        <li v-for="s in items" :key="s.project.id" class="group grid justify-items-center gap-1">
          <button type="button" class="grid size-28 place-items-center rounded-lg p-2 hover:bg-accent" :title="t('gallery.open')" @click="open(s)">
            <img v-if="s.thumbnail" :src="s.thumbnail" :alt="s.project.name" class="size-full object-contain" />
          </button>
          <span class="max-w-full truncate px-1 text-center text-sm">{{ s.project.name }}</span>
          <span class="text-xs text-muted-foreground">{{ fmt(s.project.updatedAt) }}</span>
          <div class="flex opacity-70 group-hover:opacity-100 focus-within:opacity-100">
            <Button variant="ghost" size="icon-sm" :title="t('gallery.export')" :aria-label="t('gallery.export')" @click="exportFile(s)"><Download /></Button>
            <Button variant="ghost" size="icon-sm" class="text-destructive" :title="t('gallery.delete')" :aria-label="t('gallery.delete')" @click="remove(s)"><Trash2 /></Button>
          </div>
        </li>
      </ul>
    </DialogContent>
  </Dialog>
</template>
