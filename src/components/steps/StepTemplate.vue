<script setup lang="ts">
import { computed, ref } from 'vue'
import ColorRow from '@/components/ColorRow.vue'
import DropZone from '@/components/DropZone.vue'
import Section from '@/components/Section.vue'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { t, type MessageKey } from '@/i18n'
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
  return TEMPLATES.map((tpl) => {
    const proj: IconProject = {
      ...p.value,
      template: { kind: 'builtin', id: tpl.id },
      templateColor: custom ? p.value.templateColor : tpl.defaultColor,
      iconArea: tpl.iconArea,
      style: { ...p.value.style, offsetX: 0, offsetY: 0 },
    }
    return {
      tpl,
      name: t(`tpl.${tpl.id}` as MessageKey),
      hint: tpl.hint || t('tpl.anywhere'),
      svg: renderSvg(proj, store.assets, { size: 96, idPrefix: `tpl-${tpl.id}` }),
    }
  })
})

const uploads = computed(() => [...new Set(store.recentUploads.templates)].map((id) => store.assets[id]).filter(Boolean))

async function onFile(f: File) {
  error.value = null
  try {
    await store.uploadTemplate(f)
    ui.editArea = true
  } catch {
    error.value = t('error.upload')
  }
}
</script>

<template>
  <div class="grid grid-cols-[minmax(0,1fr)] gap-8">
    <Section :title="t('folder.style')">
      <div class="grid grid-cols-3 gap-x-1 gap-y-3 sm:grid-cols-5 lg:grid-cols-3">
        <button
          v-for="c in cards"
          :key="c.tpl.id"
          type="button"
          :aria-pressed="activeBuiltin === c.tpl.id"
          :class="cn(
            'group flex flex-col items-center gap-1.5 rounded-lg px-1 pt-2 pb-2.5 text-center',
            activeBuiltin === c.tpl.id ? 'bg-accent' : 'hover:bg-accent/60',
          )"
          @click="store.setBuiltinTemplate(c.tpl.id)"
        >
          <div class="size-16 [&>svg]:size-full" v-html="c.svg" />
          <span
            :class="cn(
              'rounded px-1.5 text-[13px] leading-5',
              activeBuiltin === c.tpl.id ? 'bg-folder font-medium text-folder-ink' : '',
            )"
          >{{ c.name }}</span>
          <span class="text-[11px] leading-tight text-muted-foreground">{{ c.hint }}</span>
        </button>
      </div>
    </Section>

    <Section v-if="activeBuiltin" :title="t('folder.color')">
      <ColorRow v-model="store.project.templateColor" />
    </Section>

    <Section :title="t('folder.own')" :hint="t('folder.ownHint')">
      <DropZone :accept="TEMPLATE_ACCEPT" :title="t('folder.upload')" :hint="t('folder.uploadFormats')" @file="onFile" />
      <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
      <div v-if="uploads.length" class="flex flex-wrap gap-2">
        <button
          v-for="a in uploads"
          :key="a.id"
          type="button"
          :title="a.name"
          :aria-pressed="activeUpload === a.id"
          :class="cn('checker size-16 rounded-lg p-1', activeUpload === a.id ? 'ring-2 ring-folder' : 'ring-1 ring-border hover:ring-foreground/30')"
          @click="store.useUploadedTemplate(a.id)"
        >
          <img :src="a.dataUrl" :alt="a.name" class="size-full object-contain" />
        </button>
      </div>
    </Section>

    <Section :title="t('area.title')" :hint="t('area.hint')">
      <template #action>
        <Switch v-model="ui.editArea" :aria-label="t('area.title')" />
      </template>
      <Button variant="outline" size="sm" class="justify-self-start" @click="store.resetArea()">{{ t('area.reset') }}</Button>
    </Section>
  </div>
</template>
