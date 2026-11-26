import { useStorage } from '@vueuse/core'
import { defineStore } from 'pinia'
import { ref } from 'vue'

export type StageBackground = 'auto' | 'light' | 'dark' | 'checker'

export const useUiStore = defineStore('ui', () => {
  const step = ref<1 | 2 | 3>(1)
  const editArea = ref(false)
  const background = useStorage<StageBackground>('focons:stage', 'auto')
  const iconTab = useStorage<'fa' | 'lucide' | 'upload'>('focons:icon-tab', 'fa')
  const galleryOpen = ref(false)
  return { step, editArea, background, iconTab, galleryOpen }
})
