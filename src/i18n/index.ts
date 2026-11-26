import { useStorage } from '@vueuse/core'
import { computed } from 'vue'
import de from './de'
import en, { type Messages } from './en'
import es from './es'

export type Locale = 'en' | 'de' | 'es'
export const LOCALES: { id: Locale; label: string; name: string }[] = [
  { id: 'en', label: 'EN', name: 'English' },
  { id: 'de', label: 'DE', name: 'Deutsch' },
  { id: 'es', label: 'ES', name: 'Español' },
]

const dictionaries: Record<Locale, Messages> = { en, de, es }

function detect(): Locale {
  if (typeof navigator === 'undefined') return 'en'
  const langs = [...(navigator.languages ?? []), navigator.language].filter((l): l is string => typeof l === 'string')
  for (const lang of langs) {
    const short = lang.slice(0, 2).toLowerCase()
    if (short === 'de' || short === 'es' || short === 'en') return short
  }
  return 'en'
}

export const locale = useStorage<Locale>('focons:lang', detect())

export type MessageKey = keyof Messages

/** Translate a key; `{name}` placeholders are filled from `vars`. */
export function t(key: MessageKey, vars?: Record<string, string | number>): string {
  const dict = dictionaries[locale.value] ?? en
  let s: string = dict[key] ?? en[key] ?? key
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
  return s
}

export const dateLocale = computed(() => ({ en: 'en-GB', de: 'de-AT', es: 'es-ES' })[locale.value])

if (typeof document !== 'undefined') {
  document.documentElement.lang = locale.value
}
