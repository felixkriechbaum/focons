<script setup lang="ts">
import { computed, ref } from 'vue'
import { Ban, Search } from '@lucide/vue'
import DropZone from '@/components/DropZone.vue'
import Section from '@/components/Section.vue'
import StyleControls from '@/components/StyleControls.vue'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { t } from '@/i18n'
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

const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

function thumb(r: IconRef) {
  const m = iconMarkup(r, store.assets, { ...store.project.style, strokeWidth: 2 }, 'currentColor')
  return m ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.w} ${m.h}">${m.markup}</svg>` : ''
}

const filtered = computed(() => {
  const q = fold(query.value.trim())
  if (!q) return CATALOG
  return CATALOG.filter(([fa, lu, kw]) => fa.includes(q) || lu.includes(q) || fold(kw).includes(q))
})

// Thumbnails don't depend on the query, so build them once.
const allThumbs = {
  fa: new Map(CATALOG.map(([fa]) => [fa, thumb({ kind: 'fa', name: fa })])),
  lucide: new Map(CATALOG.map(([, lu]) => [lu, thumb({ kind: 'lucide', name: lu })])),
}
const lists = computed(() => ({
  fa: filtered.value.map(([fa]) => ({ ref: { kind: 'fa', name: fa } as IconRef, label: fa, svg: allThumbs.fa.get(fa)! })),
  lucide: filtered.value.map(([, lu]) => ({ ref: { kind: 'lucide', name: lu } as IconRef, label: lu, svg: allThumbs.lucide.get(lu)! })),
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
  } catch {
    error.value = t('error.upload')
  }
}

const cell = 'grid h-10 place-items-center rounded-md [&>svg]:size-5'
const selected = 'bg-folder text-folder-ink'
</script>

<template>
  <div class="grid grid-cols-[minmax(0,1fr)] gap-8">
    <Section :title="t('icon.title')">
      <Tabs v-model="ui.iconTab" class="gap-3">
        <TabsList class="w-full">
          <TabsTrigger value="fa">Font Awesome</TabsTrigger>
          <TabsTrigger value="lucide">Lucide</TabsTrigger>
          <TabsTrigger value="upload">{{ t('icon.own') }}</TabsTrigger>
        </TabsList>

        <div v-if="ui.iconTab !== 'upload'" class="relative">
          <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input v-model="query" type="search" :placeholder="t('icon.search')" :aria-label="t('icon.searchLabel')" class="pl-8" />
        </div>

        <TabsContent v-for="lib in ['fa', 'lucide'] as const" :key="lib" :value="lib">
          <div class="grid max-h-[232px] grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-0.5 overflow-y-auto rounded-lg bg-muted/60 p-1">
            <button
              type="button"
              :title="t('icon.none')"
              :aria-label="t('icon.none')"
              :class="cn(cell, 'text-muted-foreground', !store.project.icon ? selected : 'hover:bg-background')"
              @click="store.project.icon = null"
            >
              <Ban class="size-5" />
            </button>
            <button
              v-for="x in lists[lib]"
              :key="x.label"
              type="button"
              :title="x.label"
              :aria-label="x.label"
              :aria-pressed="isActive(x.ref)"
              :class="cn(cell, isActive(x.ref) ? selected : 'hover:bg-background')"
              @click="pick(x.ref)"
              v-html="x.svg"
            />
          </div>
          <p v-if="!lists[lib].length" class="py-6 text-center text-sm text-muted-foreground">
            {{ t('icon.noResults', { query }) }}
          </p>
        </TabsContent>

        <TabsContent value="upload" class="grid gap-3">
          <DropZone :accept="ICON_ACCEPT" :title="t('icon.upload')" :hint="t('icon.uploadFormats')" @file="onFile" />
          <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
          <div v-if="uploads.length" class="flex flex-wrap gap-2">
            <button
              v-for="a in uploads"
              :key="a.id"
              type="button"
              :title="a.name"
              :aria-pressed="isActive({ kind: 'upload', assetId: a.id })"
              :class="cn('checker size-12 rounded-lg p-1.5', isActive({ kind: 'upload', assetId: a.id }) ? 'ring-2 ring-folder' : 'ring-1 ring-border hover:ring-foreground/30')"
              @click="pick({ kind: 'upload', assetId: a.id })"
            >
              <img :src="a.dataUrl" :alt="a.name" class="size-full object-contain" />
            </button>
          </div>
        </TabsContent>
      </Tabs>
    </Section>

    <StyleControls v-if="store.project.icon" />
  </div>
</template>
