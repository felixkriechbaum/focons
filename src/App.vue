<script setup lang="ts">
import { computed, onMounted, watch, watchEffect } from 'vue'
import { useDark, useEventListener, useToggle } from '@vueuse/core'
import { FilePlus2, FolderHeart, Moon, Redo2, Sun, Undo2 } from '@lucide/vue'
import IconPreview from '@/components/IconPreview.vue'
import ProjectGallery from '@/components/ProjectGallery.vue'
import SizeShelf from '@/components/SizeShelf.vue'
import StepExport from '@/components/steps/StepExport.vue'
import StepIcon from '@/components/steps/StepIcon.vue'
import StepTemplate from '@/components/steps/StepTemplate.vue'
import { Button } from '@/components/ui/button'
import { LOCALES, locale, t } from '@/i18n'
import { cn } from '@/lib/utils'
import { hexToOklch, oklchToHex } from '@/render/color'
import { renderSvg, safeColor } from '@/render/renderSvg'
import { createProject, useProjectStore } from '@/stores/project'
import { useUiStore } from '@/stores/ui'

const store = useProjectStore()
const ui = useUiStore()
const isDark = useDark()
const toggleDark = useToggle(isDark)

onMounted(() => store.init())

const steps = computed(() => [
  { n: 1 as const, title: t('step.folder') },
  { n: 2 as const, title: t('step.icon') },
  { n: 3 as const, title: t('step.export') },
])

watch(
  () => ui.step,
  (s) => {
    if (s !== 1) ui.editArea = false
  },
)

watchEffect(() => {
  document.documentElement.lang = locale.value
})

// The interface accent is the colour of the folder being built.
watchEffect(() => {
  const p = store.project
  const color =
    p.template.kind === 'builtin' ? safeColor(p.templateColor, '#3584e4') : safeColor(p.sampledColor, '#6f8396')
  const o = hexToOklch(color)
  const root = document.documentElement.style
  root.setProperty('--folder', color)
  root.setProperty('--folder-ink', o.l > 0.72 ? '#1d232b' : '#ffffff')
  root.setProperty(
    '--folder-text',
    isDark.value ? oklchToHex({ ...o, l: Math.max(o.l, 0.76) }) : oklchToHex({ ...o, l: Math.min(o.l, 0.52) }),
  )
})

const logo = renderSvg({ ...createProject(), icon: { kind: 'fa', name: 'star' } }, {}, { size: 28, idPrefix: 'logo' })

const { undo, redo, canUndo, canRedo } = store.history

useEventListener(window, 'keydown', (e: KeyboardEvent) => {
  const target = e.target as HTMLElement
  if (target.closest('input, textarea, select, [contenteditable]')) return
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
  if (confirm(t('confirm.new'))) {
    store.newProject()
    ui.step = 1
  }
}
</script>

<template>
  <div class="flex min-h-dvh flex-col lg:h-dvh">
    <header class="flex h-13 shrink-0 items-center gap-1 border-b bg-background px-3 sm:px-4">
      <div class="mr-auto flex items-center gap-2">
        <div class="size-7 [&>svg]:size-full" v-html="logo" />
        <span class="text-[17px] font-semibold tracking-tight">focons</span>
      </div>
      <div class="hidden items-center gap-1 sm:flex">
        <Button variant="ghost" size="icon-sm" :title="t('action.undo')" :aria-label="t('action.undo')" :disabled="!canUndo" @click="undo()"><Undo2 /></Button>
        <Button variant="ghost" size="icon-sm" :title="t('action.redo')" :aria-label="t('action.redo')" :disabled="!canRedo" @click="redo()"><Redo2 /></Button>
        <div class="mx-1.5 h-5 w-px bg-border" />
      </div>
      <Button variant="ghost" size="sm" @click="newProject"><FilePlus2 /><span class="hidden sm:inline">{{ t('action.new') }}</span></Button>
      <Button variant="ghost" size="sm" @click="ui.galleryOpen = true">
        <FolderHeart /><span class="hidden sm:inline">{{ t('action.myIcons') }}</span>
      </Button>
      <div class="mx-1.5 hidden h-5 w-px bg-border sm:block" />
      <div class="flex" role="radiogroup" :aria-label="t('action.language')">
        <button
          v-for="l in LOCALES"
          :key="l.id"
          type="button"
          role="radio"
          :aria-checked="locale === l.id"
          :title="l.name"
          :class="cn(
            'h-8 rounded-md px-2 text-xs font-medium transition-colors',
            locale === l.id ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
          )"
          @click="locale = l.id"
        >
          <span :class="locale === l.id && 'border-b-2 border-folder pb-0.5'">{{ l.label }}</span>
        </button>
      </div>
      <Button variant="ghost" size="icon-sm" :title="isDark ? t('action.light') : t('action.dark')" @click="toggleDark()">
        <Sun v-if="isDark" /><Moon v-else />
      </Button>
    </header>

    <div class="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(380px,440px)_minmax(0,1fr)]">
      <!-- Stage: first on small screens, right-hand side on desktop -->
      <main class="order-1 flex min-h-0 flex-col lg:order-2">
        <IconPreview class="flex-1" />
        <SizeShelf class="hidden sm:grid" />
      </main>

      <!-- Controls -->
      <aside class="order-2 flex min-h-0 flex-col border-t bg-background lg:order-1 lg:border-t-0 lg:border-r">
        <nav class="flex shrink-0 border-b px-2" :aria-label="t('step.label')">
          <button
            v-for="s in steps"
            :key="s.n"
            type="button"
            :aria-current="ui.step === s.n ? 'step' : undefined"
            :class="cn(
              '-mb-px flex flex-1 items-center justify-center gap-2 border-b-2 px-2 py-3 text-sm transition-colors',
              ui.step === s.n ? 'border-folder font-semibold text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
            )"
            @click="ui.step = s.n"
          >
            <span
              :class="cn(
                'grid size-5 place-items-center rounded-full text-[11px] font-semibold',
                ui.step === s.n ? 'bg-folder text-folder-ink' : 'bg-muted text-muted-foreground',
              )"
            >{{ s.n }}</span>
            {{ s.title }}
          </button>
        </nav>

        <div class="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-5 py-6">
          <StepTemplate v-if="ui.step === 1" />
          <StepIcon v-else-if="ui.step === 2" />
          <StepExport v-else />
        </div>

        <div class="flex shrink-0 items-center justify-between gap-3 border-t px-5 py-3">
          <Button v-if="ui.step > 1" variant="ghost" size="sm" @click="ui.step = (ui.step - 1) as 1 | 2">
            {{ t('nav.back') }}
          </Button>
          <p v-else class="text-xs text-muted-foreground">{{ t('footer.local') }}</p>
          <Button v-if="ui.step < 3" size="sm" @click="ui.step = (ui.step + 1) as 2 | 3">
            {{ ui.step === 1 ? t('nav.toIcon') : t('nav.toExport') }}
          </Button>
        </div>
      </aside>
    </div>

    <ProjectGallery />
  </div>
</template>
