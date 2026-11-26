<script setup lang="ts">
import { ref } from 'vue'
import { Upload } from '@lucide/vue'

defineProps<{ accept: string; title: string; hint: string }>()
const emit = defineEmits<{ file: [File] }>()
const over = ref(false)
const input = ref<HTMLInputElement>()

function onDrop(e: DragEvent) {
  over.value = false
  const f = e.dataTransfer?.files?.[0]
  if (f) emit('file', f)
}
function onPick(e: Event) {
  const el = e.target as HTMLInputElement
  const f = el.files?.[0]
  if (f) emit('file', f)
  el.value = ''
}
</script>

<template>
  <button
    type="button"
    :class="[
      'flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors',
      over ? 'border-primary bg-primary/5' : 'hover:border-primary/50 hover:bg-accent/50',
    ]"
    @click="input?.click()"
    @dragover.prevent="over = true"
    @dragleave="over = false"
    @drop.prevent="onDrop"
  >
    <Upload class="size-5 text-muted-foreground" />
    <span class="text-sm font-medium">{{ title }}</span>
    <span class="text-xs text-muted-foreground">{{ hint }}</span>
    <input ref="input" type="file" class="hidden" :accept="accept" @change="onPick" />
  </button>
</template>
