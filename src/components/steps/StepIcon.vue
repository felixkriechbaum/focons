<script setup lang="ts">
import { computed, ref } from 'vue'
import { Ban, Search } from '@lucide/vue'
import DropZone from '@/components/DropZone.vue'
import StyleControls from '@/components/StyleControls.vue'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CATALOG } from '@/icons/catalog'
import { ICON_ACCEPT } from '@/lib/upload'
import { cn } from '@/lib/utils'
import { iconMarkup } from '@/render/renderSvg'
import { useProjectStore } from '@/stores/project'
import { useUiStore } from '@/stores/ui'
import type { IconRef } from '@/types'

const store = useProjectStore()
const ui = useUiStore()
const query = ref('')
const error = ref<string | null>(null)

function thumb(ref: IconRef) {
  const m = iconMarkup(ref, store.assets, { ...store.project.style, strokeWidth: 2 }, 'currentColor')
  return m ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.w} ${m.h}">${m.markup}</svg>` : ''
}

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return CATALOG
  return CATALOG.filter(([fa, lu, kw]) => fa.includes(q) || lu.includes(q) || kw.includes(q))
})

const lists = computed(() => ({
  fa: filtered.value.map(([fa]) => ({ ref: { kind: 'fa', name: fa } as IconRef, label: fa })),
  lucide: filtered.value.map(([, lu]) => ({ ref: { kind: 'lucide', name: lu } as IconRef, label: lu })),
}))
const thumbs = computed(() => ({
  fa: lists.value.fa.map((x) => ({ ...x, svg: thumb(x.ref) })),
  lucide: lists.value.lucide.map((x) => ({ ...x, svg: thumb(x.ref) })),
}))

const uploads = computed(() => [...new Set(store.recentUploads.icons)].map((id) => store.assets[id]).filter(Boolean))

function isActive(r: IconRef) {
  const i = store.project.icon
  if (!i || i.kind !== r.kind) return false
  return i.kind === 'upload' ? i.assetId === (r as { assetId: string }).assetId : i.name === (r as { name: string }).name
}

function pick(r: IconRef) {
  store.project.icon = r
  if (r.kind !== 'upload' && store.project.style.mode === 'original') store.project.style.mode = 'stamp'
}

async function onFile(f: File) {
  error.value = null
  try {
    await store.uploadIcon(f)
  } catch (e) {
    error.value = (e as Error).message
  }
}
</script>

<template>
  <div class="grid gap-6">
    <section class="grid gap-3">
      <Tabs v-model="ui.iconTab" class="gap-3">
        <TabsList class="w-full">
          <TabsTrigger value="fa">Font Awesome</TabsTrigger>
          <TabsTrigger value="lucide">Lucide</TabsTrigger>
          <TabsTrigger value="upload">Eigenes</TabsTrigger>
        </TabsList>

        <div v-if="ui.iconTab !== 'upload'" class="relative">
          <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input v-model="query" placeholder="Suchen … (z. B. musik, code, spiele)" class="pl-8" />
        </div>

        <TabsContent v-for="lib in ['fa', 'lucide'] as const" :key="lib" :value="lib">
          <div class="grid max-h-[232px] grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-1 overflow-y-auto rounded-xl border p-1.5">
            <button
              type="button"
              title="Kein Icon"
              :class="cn('grid h-10 place-items-center rounded-lg text-muted-foreground hover:bg-accent', !store.project.icon && 'bg-primary/10 text-primary ring-1 ring-primary')"
              @click="store.project.icon = null"
            >
              <Ban class="size-5" />
            </button>
            <button
              v-for="x in thumbs[lib]"
              :key="x.label"
              type="button"
              :title="x.label"
              :class="cn(
                'grid h-10 place-items-center rounded-lg hover:bg-accent [&>svg]:size-5',
                isActive(x.ref) && 'bg-primary/10 text-primary ring-1 ring-primary',
              )"
              @click="pick(x.ref)"
              v-html="x.svg"
            />
          </div>
          <p v-if="!thumbs[lib].length" class="py-6 text-center text-sm text-muted-foreground">Keine Treffer.</p>
        </TabsContent>

        <TabsContent value="upload" class="grid gap-3">
          <DropZone :accept="ICON_ACCEPT" title="Icon hochladen" hint="SVG, PNG, JPEG oder ICO" @file="onFile" />
          <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
          <div v-if="uploads.length" class="flex flex-wrap gap-2">
            <button
              v-for="a in uploads"
              :key="a.id"
              type="button"
              :title="a.name"
              :class="cn('checker size-12 rounded-lg border p-1.5', isActive({ kind: 'upload', assetId: a.id }) ? 'ring-2 ring-primary' : 'hover:border-primary/50')"
              @click="pick({ kind: 'upload', assetId: a.id })"
            >
              <img :src="a.dataUrl" :alt="a.name" class="size-full object-contain" />
            </button>
          </div>
        </TabsContent>
      </Tabs>
    </section>

    <StyleControls v-if="store.project.icon" />
  </div>
</template>
