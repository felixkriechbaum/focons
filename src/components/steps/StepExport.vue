<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, Copy, Loader2 } from '@lucide/vue'
import Section from '@/components/Section.vue'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { buildIcns, buildIco, buildSvg, buildZip, fileBase, PNG_SIZES, renderPng, renderThumbnail, type Format } from '@/export/bundle'
import { installSteps } from '@/export/install'
import { downloadBlob } from '@/export/rasterize'
import { t } from '@/i18n'
import { cn } from '@/lib/utils'
import { useProjectStore } from '@/stores/project'

const store = useProjectStore()
const busy = ref<string | null>(null)
const saved = ref(false)
const error = ref<string | null>(null)

const formats = ref<Format[]>(['png', 'svg', 'ico', 'icns'])
const pngSizes = ref<number[]>([16, 32, 48, 64, 128, 256, 512])
const singleSize = ref(256)
const base = computed(() => fileBase(store.project.name))
const guide = computed(() => installSteps(base.value))
const copied = ref<string | null>(null)

const formatInfo = computed<{ id: Format; label: string; desc: string }[]>(() => [
  { id: 'png', label: 'PNG', desc: t('export.pngFor') },
  { id: 'svg', label: 'SVG', desc: t('export.svgFor') },
  { id: 'ico', label: 'ICO', desc: t('export.icoFor') },
  { id: 'icns', label: 'ICNS', desc: t('export.icnsFor') },
])

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

async function run(key: string, fn: () => Promise<void>) {
  busy.value = key
  error.value = null
  try {
    await fn()
  } catch {
    error.value = t('error.export')
  } finally {
    busy.value = null
  }
}

const p = () => store.project
const a = () => store.assets
const bytesBlob = (b: Uint8Array, type: string) => new Blob([b as BlobPart], { type })

const dlZip = () =>
  run('zip', async () => {
    const zip = await buildZip(p(), a(), { formats: formats.value, pngSizes: [...pngSizes.value].sort((x, y) => x - y) })
    downloadBlob(bytesBlob(zip, 'application/zip'), `${base.value}.zip`)
  })
const dlPng = () =>
  run('png', async () =>
    downloadBlob(bytesBlob(await renderPng(p(), a(), singleSize.value), 'image/png'), `${base.value}-${singleSize.value}.png`),
  )
const dlSvg = () => run('svg', async () => downloadBlob(new Blob([buildSvg(p(), a())], { type: 'image/svg+xml' }), `${base.value}.svg`))
const dlIco = () => run('ico', async () => downloadBlob(bytesBlob(await buildIco(p(), a()), 'image/x-icon'), `${base.value}.ico`))
const dlIcns = () => run('icns', async () => downloadBlob(bytesBlob(await buildIcns(p(), a()), 'image/icns'), `${base.value}.icns`))

const save = () =>
  run('save', async () => {
    await store.save(await renderThumbnail(p(), a()))
    saved.value = true
    setTimeout(() => (saved.value = false), 2500)
  })
const saveCopy = () => {
  store.saveAsCopy(t('project.copySuffix'))
  return save()
}

async function copy(id: string, text: string) {
  await navigator.clipboard.writeText(text)
  copied.value = id
  setTimeout(() => (copied.value = null), 1500)
}

const chip = 'h-8 rounded-md border px-2.5 text-[13px] transition-colors'
const chipOn = 'border-folder bg-folder text-folder-ink'
</script>

<template>
  <div class="grid grid-cols-[minmax(0,1fr)] gap-8">
    <Section :title="t('export.single')" :hint="t('export.filename', { name: base })">
      <div class="flex flex-wrap items-center gap-2">
        <div class="flex items-center rounded-md border">
          <select v-model.number="singleSize" class="h-8 rounded-l-md bg-transparent pr-1 pl-2.5 text-[13px] outline-none" :aria-label="t('export.pngSize')">
            <option v-for="s in PNG_SIZES" :key="s" :value="s" class="bg-popover">{{ s }} px</option>
          </select>
          <Button size="sm" class="rounded-l-none" :disabled="!!busy" @click="dlPng">
            <Loader2 v-if="busy === 'png'" class="animate-spin" />{{ t('export.download', { format: 'PNG' }) }}
          </Button>
        </div>
        <Button v-for="f in [{ k: 'svg', fn: dlSvg }, { k: 'ico', fn: dlIco }, { k: 'icns', fn: dlIcns }]" :key="f.k" size="sm" variant="outline" :disabled="!!busy" @click="f.fn">
          <Loader2 v-if="busy === f.k" class="animate-spin" />{{ f.k.toUpperCase() }}
        </Button>
      </div>
    </Section>

    <Section :title="t('export.zip')" :hint="t('export.zipHint')">
      <div class="grid grid-cols-2 gap-2">
        <button
          v-for="f in formatInfo"
          :key="f.id"
          type="button"
          :aria-pressed="formats.includes(f.id)"
          :class="cn(
            'flex items-start gap-2 rounded-md border px-3 py-2 text-left transition-colors',
            formats.includes(f.id) ? 'border-folder' : 'text-muted-foreground hover:border-foreground/30',
          )"
          @click="formats = toggle(formats, f.id)"
        >
          <span :class="cn('mt-0.5 grid size-4 shrink-0 place-items-center rounded-sm border', formats.includes(f.id) && chipOn)">
            <Check v-if="formats.includes(f.id)" class="size-3" />
          </span>
          <span class="grid">
            <span class="text-sm font-medium text-foreground">{{ f.label }}</span>
            <span class="text-xs text-muted-foreground">{{ f.desc }}</span>
          </span>
        </button>
      </div>
      <div v-if="formats.includes('png')" class="grid gap-2">
        <span class="text-[13px]">{{ t('export.pngSizes') }}</span>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="s in PNG_SIZES"
            :key="s"
            type="button"
            :aria-pressed="pngSizes.includes(s)"
            :class="cn(chip, pngSizes.includes(s) ? chipOn : 'text-muted-foreground hover:text-foreground')"
            @click="pngSizes = toggle(pngSizes, s)"
          >{{ s }}</button>
        </div>
      </div>
      <Button
        class="justify-self-start"
        :disabled="!!busy || !formats.length || (formats.length === 1 && formats[0] === 'png' && !pngSizes.length)"
        @click="dlZip"
      >
        <Loader2 v-if="busy === 'zip'" class="animate-spin" />{{ t('export.downloadZip') }}
      </Button>
    </Section>

    <Section :title="t('export.keep')" :hint="t('export.keepHint')">
      <div class="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" :disabled="!!busy" @click="save">
          <Loader2 v-if="busy === 'save'" class="animate-spin" />{{ t('export.save') }}
        </Button>
        <Button variant="ghost" size="sm" :disabled="!!busy" @click="saveCopy">{{ t('export.saveCopy') }}</Button>
        <span v-if="saved" role="status" class="flex items-center gap-1 text-[13px] text-folder-text"><Check class="size-3.5" />{{ t('export.saved') }}</span>
      </div>
    </Section>

    <p v-if="error" role="alert" class="text-sm text-destructive">{{ error }}</p>

    <Section :title="t('install.title')">
      <Tabs default-value="gnome" class="min-w-0 gap-3">
        <TabsList class="w-full">
          <TabsTrigger v-for="g in guide" :key="g.id" :value="g.id" class="text-xs">{{ g.tab }}</TabsTrigger>
        </TabsList>
        <TabsContent v-for="g in guide" :key="g.id" :value="g.id" class="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2.5 text-[13px] leading-relaxed [overflow-wrap:anywhere]">
          <p class="text-muted-foreground">{{ g.title }}<br />{{ t('install.file') }}: {{ g.file }}</p>
          <ol class="grid gap-1">
            <li v-for="(s, i) in g.steps" :key="i" class="grid grid-cols-[1.25rem_minmax(0,1fr)]">
              <span class="text-muted-foreground">{{ i + 1 }}.</span><span>{{ s }}</span>
            </li>
          </ol>
          <div v-if="g.code" class="relative min-w-0">
            <pre class="overflow-x-auto rounded-md bg-muted p-3 pr-10 font-mono text-xs leading-relaxed [overflow-wrap:normal]">{{ g.code }}</pre>
            <Button variant="ghost" size="icon-sm" class="absolute top-1.5 right-1.5" :title="t('action.copy')" @click="copy(g.id, g.code!)">
              <Check v-if="copied === g.id" /><Copy v-else />
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </Section>
  </div>
</template>
