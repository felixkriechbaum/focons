<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, Copy, Download, FileArchive, HardDriveDownload, Loader2, Save } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { buildIcns, buildIco, buildSvg, buildZip, fileBase, PNG_SIZES, renderPng, type Format } from '@/export/bundle'
import { installSteps } from '@/export/install'
import { downloadBlob } from '@/export/rasterize'
import { cn } from '@/lib/utils'
import { useProjectStore } from '@/stores/project'

const store = useProjectStore()
const busy = ref<string | null>(null)
const savedAt = ref<number | null>(null)
const error = ref<string | null>(null)

const formats = ref<Format[]>(['png', 'svg', 'ico', 'icns'])
const pngSizes = ref<number[]>([16, 32, 48, 64, 128, 256, 512])
const singleSize = ref(256)
const base = computed(() => fileBase(store.project.name))
const guide = computed(() => installSteps(base.value))
const copied = ref<string | null>(null)

const FORMAT_INFO: { id: Format; label: string; desc: string }[] = [
  { id: 'png', label: 'PNG', desc: 'Linux, universell' },
  { id: 'svg', label: 'SVG', desc: 'GNOME, KDE (Vektor)' },
  { id: 'ico', label: 'ICO', desc: 'Windows, 16–256 px' },
  { id: 'icns', label: 'ICNS', desc: 'macOS, 16–1024 px' },
]

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

async function run(key: string, fn: () => Promise<void>) {
  busy.value = key
  error.value = null
  try {
    await fn()
  } catch (e) {
    error.value = (e as Error).message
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
const dlSvg = () =>
  run('svg', async () => downloadBlob(new Blob([buildSvg(p(), a())], { type: 'image/svg+xml' }), `${base.value}.svg`))
const dlIco = () =>
  run('ico', async () => downloadBlob(bytesBlob(await buildIco(p(), a()), 'image/x-icon'), `${base.value}.ico`))
const dlIcns = () =>
  run('icns', async () => downloadBlob(bytesBlob(await buildIcns(p(), a()), 'image/icns'), `${base.value}.icns`))

const save = () =>
  run('save', async () => {
    const png = await renderPng(p(), a(), 128)
    const thumb = await new Promise<string>((res) => {
      const r = new FileReader()
      r.onload = () => res(r.result as string)
      r.readAsDataURL(bytesBlob(png, 'image/png'))
    })
    await store.save(thumb)
    savedAt.value = Date.now()
  })

async function copy(id: string, text: string) {
  await navigator.clipboard.writeText(text)
  copied.value = id
  setTimeout(() => (copied.value = null), 1500)
}
</script>

<template>
  <div class="grid gap-6">
    <section class="grid gap-2">
      <Label for="name">Name</Label>
      <Input id="name" v-model="store.project.name" placeholder="z. B. Musik" />
      <p class="text-xs text-muted-foreground">Dateiname: <span class="font-mono">{{ base }}</span></p>
    </section>

    <section class="grid gap-3">
      <h3 class="text-sm font-semibold">Einzeln herunterladen</h3>
      <div class="flex flex-wrap items-center gap-2">
        <div class="flex items-center gap-1 rounded-md border p-0.5">
          <select v-model.number="singleSize" class="h-8 rounded bg-transparent px-2 text-sm outline-none" aria-label="PNG-Größe">
            <option v-for="s in PNG_SIZES" :key="s" :value="s" class="bg-popover">{{ s }} px</option>
          </select>
          <Button size="sm" :disabled="!!busy" @click="dlPng">
            <Loader2 v-if="busy === 'png'" class="animate-spin" /><Download v-else /> PNG
          </Button>
        </div>
        <Button size="sm" variant="outline" :disabled="!!busy" @click="dlSvg">
          <Loader2 v-if="busy === 'svg'" class="animate-spin" /><Download v-else /> SVG
        </Button>
        <Button size="sm" variant="outline" :disabled="!!busy" @click="dlIco">
          <Loader2 v-if="busy === 'ico'" class="animate-spin" /><Download v-else /> ICO
        </Button>
        <Button size="sm" variant="outline" :disabled="!!busy" @click="dlIcns">
          <Loader2 v-if="busy === 'icns'" class="animate-spin" /><Download v-else /> ICNS
        </Button>
      </div>
    </section>

    <section class="grid gap-3 rounded-xl border bg-card p-4">
      <h3 class="text-sm font-semibold">Paket als ZIP</h3>
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <button
          v-for="f in FORMAT_INFO"
          :key="f.id"
          type="button"
          :class="cn(
            'flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors',
            formats.includes(f.id) ? 'border-primary bg-primary/5' : 'opacity-60 hover:opacity-100',
          )"
          @click="formats = toggle(formats, f.id)"
        >
          <span class="flex items-center gap-1.5 text-sm font-medium">
            <Check v-if="formats.includes(f.id)" class="size-3.5 text-primary" />{{ f.label }}
          </span>
          <span class="text-[11px] text-muted-foreground">{{ f.desc }}</span>
        </button>
      </div>
      <div v-if="formats.includes('png')" class="grid gap-1.5">
        <span class="text-xs text-muted-foreground">PNG-Größen</span>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="s in PNG_SIZES"
            :key="s"
            type="button"
            :class="cn(
              'h-7 rounded-full border px-2.5 font-mono text-xs',
              pngSizes.includes(s) ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-accent',
            )"
            @click="pngSizes = toggle(pngSizes, s)"
          >{{ s }}</button>
        </div>
      </div>
      <Button :disabled="!!busy || !formats.length || (formats.length === 1 && formats[0] === 'png' && !pngSizes.length)" @click="dlZip">
        <Loader2 v-if="busy === 'zip'" class="animate-spin" /><FileArchive v-else /> ZIP herunterladen
      </Button>
    </section>

    <section class="grid gap-3">
      <h3 class="text-sm font-semibold">Zum späteren Bearbeiten</h3>
      <div class="flex flex-wrap items-center gap-2">
        <Button variant="secondary" :disabled="!!busy" @click="save">
          <Loader2 v-if="busy === 'save'" class="animate-spin" /><Save v-else /> Im Browser speichern
        </Button>
        <Button variant="ghost" :disabled="!!busy" @click="store.saveAsCopy(); save()">
          <HardDriveDownload /> Als Kopie speichern
        </Button>
        <span v-if="savedAt" class="text-xs text-emerald-600 dark:text-emerald-400">Gespeichert ✓</span>
      </div>
      <p class="text-xs text-muted-foreground">
        Gespeichert wird lokal in diesem Browser (IndexedDB) – unter „Meine Icons“ wieder öffnen.
      </p>
    </section>

    <p v-if="error" class="text-sm text-destructive">{{ error }}</p>

    <section class="grid gap-3">
      <h3 class="text-sm font-semibold">Icon setzen</h3>
      <Tabs default-value="gnome" class="gap-3">
        <TabsList class="w-full">
          <TabsTrigger v-for="g in guide" :key="g.id" :value="g.id" class="text-xs">{{ g.title.split(' /')[0] }}</TabsTrigger>
        </TabsList>
        <TabsContent v-for="g in guide" :key="g.id" :value="g.id" class="grid gap-2 text-sm">
          <p class="text-xs text-muted-foreground">{{ g.title }} · {{ g.apps }} · Datei: <span class="font-mono">{{ g.file }}</span></p>
          <ol class="list-decimal space-y-1 pl-5">
            <li v-for="(s, i) in g.steps" :key="i">{{ s }}</li>
          </ol>
          <div v-if="g.code" class="relative">
            <pre class="overflow-x-auto rounded-lg bg-muted p-3 pr-10 font-mono text-xs leading-relaxed">{{ g.code }}</pre>
            <Button variant="ghost" size="icon-sm" class="absolute top-1.5 right-1.5" title="Kopieren" @click="copy(g.id, g.code!)">
              <Check v-if="copied === g.id" /><Copy v-else />
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </section>
  </div>
</template>
