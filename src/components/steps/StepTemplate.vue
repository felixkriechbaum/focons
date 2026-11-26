<script setup lang="ts">
import { computed, ref } from 'vue'
import { RotateCcw, SquareDashed } from '@lucide/vue'
import ColorRow from '@/components/ColorRow.vue'
import DropZone from '@/components/DropZone.vue'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { TEMPLATE_ACCEPT } from '@/lib/upload'
import { cn } from '@/lib/utils'
import { renderSvg } from '@/render/renderSvg'
import { useProjectStore } from '@/stores/project'
import { useUiStore } from '@/stores/ui'
import { getTemplate, TEMPLATES } from '@/templates'
import type { IconProject } from '@/types'

const store = useProjectStore()
const ui = useUiStore()
const error = ref<string | null>(null)

const p = computed(() => store.project)
const activeBuiltin = computed(() => (p.value.template.kind === 'builtin' ? p.value.template.id : null))
const activeUpload = computed(() => (p.value.template.kind === 'upload' ? p.value.template.assetId : null))

const cards = computed(() => {
  const custom = activeBuiltin.value && p.value.templateColor !== getTemplate(activeBuiltin.value).defaultColor
  return TEMPLATES.map((t) => {
    const proj: IconProject = {
      ...p.value,
      template: { kind: 'builtin', id: t.id },
      templateColor: custom ? p.value.templateColor : t.defaultColor,
      iconArea: t.iconArea,
      style: { ...p.value.style, offsetX: 0, offsetY: 0 },
    }
    return { t, svg: renderSvg(proj, store.assets, { size: 96, idPrefix: `tpl-${t.id}` }) }
  })
})

const uploads = computed(() =>
  [...new Set(store.recentUploads.templates)].map((id) => store.assets[id]).filter(Boolean),
)

async function onFile(f: File) {
  error.value = null
  try {
    await store.uploadTemplate(f)
    ui.editArea = true
  } catch (e) {
    error.value = (e as Error).message
  }
}
</script>

<template>
  <div class="grid gap-6">
    <section class="grid gap-3">
      <h3 class="text-sm font-semibold">Vorlage</h3>
      <div class="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-3 xl:grid-cols-5">
        <button
          v-for="c in cards"
          :key="c.t.id"
          type="button"
          :class="cn(
            'flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition-colors',
            activeBuiltin === c.t.id ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-accent',
          )"
          @click="store.setBuiltinTemplate(c.t.id)"
        >
          <div class="size-16 [&>svg]:size-full" v-html="c.svg" />
          <span class="text-xs font-medium">{{ c.t.name }}</span>
          <span class="text-[10px] leading-tight text-muted-foreground">{{ c.t.hint }}</span>
        </button>
      </div>
    </section>

    <section v-if="activeBuiltin" class="grid gap-3">
      <h3 class="text-sm font-semibold">Ordnerfarbe</h3>
      <ColorRow v-model="store.project.templateColor" />
    </section>

    <section class="grid gap-3">
      <h3 class="text-sm font-semibold">Eigene Vorlage</h3>
      <DropZone
        :accept="TEMPLATE_ACCEPT"
        title="Ordner-Vorlage hochladen"
        hint="SVG, PNG, JPEG oder WebP – ideal quadratisch mit transparentem Hintergrund"
        @file="onFile"
      />
      <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
      <div v-if="uploads.length" class="flex flex-wrap gap-2">
        <button
          v-for="a in uploads"
          :key="a.id"
          type="button"
          :title="a.name"
          :class="cn('checker size-16 rounded-lg border p-1', activeUpload === a.id ? 'ring-2 ring-primary' : 'hover:border-primary/50')"
          @click="store.useUploadedTemplate(a.id)"
        >
          <img :src="a.dataUrl" :alt="a.name" class="size-full object-contain" />
        </button>
      </div>
    </section>

    <section class="grid gap-3 rounded-xl border bg-card p-4">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <SquareDashed class="size-4 shrink-0 text-pink-500" />
          <div>
            <div class="text-sm font-medium">Icon-Bereich bearbeiten</div>
            <div class="text-xs text-muted-foreground">In der Vorschau verschieben oder an der Ecke skalieren.</div>
          </div>
        </div>
        <Switch v-model="ui.editArea" />
      </div>
      <Button variant="ghost" size="sm" class="justify-self-start" @click="store.resetArea()">
        <RotateCcw /> Bereich zurücksetzen
      </Button>
    </section>
  </div>
</template>
