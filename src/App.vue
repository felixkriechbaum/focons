<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useDark, useEventListener, useToggle } from '@vueuse/core'
import { ArrowLeft, ArrowRight, FilePlus2, FolderHeart, Moon, Redo2, Sun, Undo2 } from '@lucide/vue'
import IconPreview from '@/components/IconPreview.vue'
import ProjectGallery from '@/components/ProjectGallery.vue'
import SizePreviews from '@/components/SizePreviews.vue'
import StepExport from '@/components/steps/StepExport.vue'
import StepIcon from '@/components/steps/StepIcon.vue'
import StepTemplate from '@/components/steps/StepTemplate.vue'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { renderSvg } from '@/render/renderSvg'
import { createProject, useProjectStore } from '@/stores/project'
import { useUiStore } from '@/stores/ui'

const store = useProjectStore()
const ui = useUiStore()
const isDark = useDark()
const toggleDark = useToggle(isDark)

onMounted(() => store.init())

const STEPS = [
  { n: 1 as const, title: 'Ordner', sub: 'Vorlage & Farbe' },
  { n: 2 as const, title: 'Icon', sub: 'Auswahl & Stil' },
  { n: 3 as const, title: 'Export', sub: 'Download & Speichern' },
]

// The area editor only makes sense in step 1.
watch(
  () => ui.step,
  (s) => {
    if (s !== 1) ui.editArea = false
  },
)

const logo = renderSvg({ ...createProject(), icon: { kind: 'fa', name: 'star' } }, {}, { size: 32, idPrefix: 'logo' })

const { undo, redo, canUndo, canRedo } = store.history

useEventListener(window, 'keydown', (e: KeyboardEvent) => {
  const t = e.target as HTMLElement
  if (t.closest('input, textarea, select, [contenteditable]')) return
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    if (e.shiftKey) redo()
    else undo()
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
    e.preventDefault()
    redo()
  }
})

function newProject() {
  if (confirm('Neues Icon beginnen? Nicht gespeicherte Änderungen gehen verloren.')) {
    store.newProject()
    ui.step = 1
  }
}

const BGS = computed(() => [
  { v: 'checker' as const, label: 'Transparent' },
  { v: 'light' as const, label: 'Hell' },
  { v: 'dark' as const, label: 'Dunkel' },
])
</script>

<template>
  <div class="min-h-dvh">
    <header class="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
      <div class="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4">
        <div class="flex items-center gap-2">
          <div class="size-7 [&>svg]:size-full" v-html="logo" />
          <span class="text-lg font-semibold tracking-tight">focons</span>
        </div>
        <div class="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" title="Rückgängig (Strg+Z)" :disabled="!canUndo" @click="undo()"><Undo2 /></Button>
          <Button variant="ghost" size="icon-sm" title="Wiederholen (Strg+Umschalt+Z)" :disabled="!canRedo" @click="redo()"><Redo2 /></Button>
          <div class="mx-1 h-5 w-px bg-border" />
          <Button variant="ghost" size="sm" @click="newProject"><FilePlus2 /><span class="hidden sm:inline">Neu</span></Button>
          <Button variant="ghost" size="sm" @click="ui.galleryOpen = true"><FolderHeart /><span class="hidden sm:inline">Meine Icons</span></Button>
          <Button variant="ghost" size="icon-sm" :title="isDark ? 'Hell' : 'Dunkel'" @click="toggleDark()">
            <Sun v-if="isDark" /><Moon v-else />
          </Button>
        </div>
      </div>
    </header>

    <main class="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-8">
      <!-- Preview (first on mobile, right column on desktop) -->
      <div class="lg:order-2">
        <div class="grid gap-4 lg:sticky lg:top-20">
          <IconPreview :edit-area="ui.editArea" :background="ui.background" />
          <div class="flex items-center justify-between gap-2">
            <div class="flex gap-1 rounded-lg border p-0.5">
              <button
                v-for="b in BGS"
                :key="b.v"
                type="button"
                :class="cn('rounded-md px-2.5 py-1 text-xs', ui.background === b.v ? 'bg-secondary font-medium' : 'text-muted-foreground hover:text-foreground')"
                @click="ui.background = b.v"
              >{{ b.label }}</button>
            </div>
            <span class="truncate text-xs text-muted-foreground">{{ store.project.name }}</span>
          </div>
          <SizePreviews class="hidden sm:grid" />
        </div>
      </div>

      <!-- Wizard -->
      <div class="grid content-start gap-5 lg:order-1">
        <nav class="grid grid-cols-3 gap-2" aria-label="Schritte">
          <button
            v-for="s in STEPS"
            :key="s.n"
            type="button"
            :class="cn(
              'flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors',
              ui.step === s.n ? 'border-primary bg-primary/5' : 'hover:bg-accent',
            )"
            @click="ui.step = s.n"
          >
            <span
              :class="cn(
                'grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold',
                ui.step === s.n ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
              )"
            >{{ s.n }}</span>
            <span class="grid min-w-0">
              <span class="truncate text-sm font-medium">{{ s.title }}</span>
              <span class="hidden truncate text-[11px] text-muted-foreground sm:block">{{ s.sub }}</span>
            </span>
          </button>
        </nav>

        <div class="rounded-2xl border bg-card p-4 sm:p-5">
          <StepTemplate v-if="ui.step === 1" />
          <StepIcon v-else-if="ui.step === 2" />
          <StepExport v-else />
        </div>

        <div class="flex justify-between">
          <Button v-if="ui.step > 1" variant="ghost" @click="ui.step = (ui.step - 1) as 1 | 2"><ArrowLeft /> Zurück</Button>
          <span v-else />
          <Button v-if="ui.step < 3" @click="ui.step = (ui.step + 1) as 2 | 3">Weiter <ArrowRight /></Button>
        </div>
      </div>
    </main>

    <footer class="mx-auto max-w-7xl px-4 pb-8 text-xs text-muted-foreground">
      Läuft komplett im Browser – nichts wird hochgeladen. Icons: Font Awesome Free (CC BY 4.0), Lucide (ISC).
    </footer>

    <ProjectGallery />
  </div>
</template>
