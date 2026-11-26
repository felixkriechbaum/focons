<script setup lang="ts">
import { ref, watch } from 'vue'
import { Download, FolderOpen, Trash2, Upload } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { fileBase } from '@/export/bundle'
import { downloadBlob } from '@/export/rasterize'
import {
  collectGarbage,
  deleteProject,
  listProjects,
  loadAssets,
  saveProject,
  type ProjectFile,
  type SavedProject,
} from '@/lib/storage'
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
  if (!confirm(`„${s.project.name}“ löschen?`)) return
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
    if (data?.focons !== 1 || !data.project?.template) throw new Error('Keine gültige focons-Datei')
    const project = { ...data.project, id: newId(), updatedAt: Date.now() }
    for (const a of data.assets ?? []) store.addAsset(a)
    await saveProject({ project, thumbnail: '' }, data.assets ?? [])
    await refresh()
  } catch (err) {
    error.value = (err as Error).message
  }
}

const fmt = (t: number) => new Date(t).toLocaleString('de-AT', { dateStyle: 'medium', timeStyle: 'short' })
</script>

<template>
  <Dialog v-model:open="ui.galleryOpen">
    <DialogContent class="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle>Meine Icons</DialogTitle>
        <DialogDescription>Lokal in diesem Browser gespeicherte Projekte.</DialogDescription>
      </DialogHeader>

      <div class="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" @click="fileInput?.click()"><Upload /> Projektdatei importieren</Button>
        <input ref="fileInput" type="file" accept=".json,application/json" class="hidden" @change="importFile" />
      </div>
      <p v-if="error" class="text-sm text-destructive">{{ error }}</p>

      <div v-if="!items.length" class="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
        Noch nichts gespeichert. In Schritt 3 „Im Browser speichern“ wählen.
      </div>
      <div v-else class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        <div v-for="s in items" :key="s.project.id" class="group flex flex-col overflow-hidden rounded-xl border bg-card">
          <button type="button" class="checker grid aspect-square place-items-center p-4" @click="open(s)">
            <img v-if="s.thumbnail" :src="s.thumbnail" :alt="s.project.name" class="size-full object-contain" />
            <FolderOpen v-else class="size-10 text-muted-foreground" />
          </button>
          <div class="grid gap-0.5 border-t px-2.5 py-2">
            <span class="truncate text-sm font-medium">{{ s.project.name }}</span>
            <span class="text-[11px] text-muted-foreground">{{ fmt(s.project.updatedAt) }}</span>
          </div>
          <div class="flex border-t">
            <Button variant="ghost" size="sm" class="flex-1 rounded-none" @click="open(s)">Öffnen</Button>
            <Button variant="ghost" size="icon-sm" class="rounded-none" title="Als Datei exportieren" @click="exportFile(s)"><Download /></Button>
            <Button variant="ghost" size="icon-sm" class="rounded-none text-destructive" title="Löschen" @click="remove(s)"><Trash2 /></Button>
          </div>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>
