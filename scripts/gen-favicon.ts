import { renderSvg } from '../src/render/renderSvg'
import { createProject } from '../src/stores/project'

const p = { ...createProject(), icon: { kind: 'fa' as const, name: 'star' } }
await Bun.write(new URL('../public/favicon.svg', import.meta.url).pathname, renderSvg(p, {}, { size: 64, idPrefix: 'fav' }))
