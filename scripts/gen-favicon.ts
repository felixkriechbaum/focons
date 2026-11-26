import { renderSvg } from '../src/render/renderSvg'
import { createProject } from '../src/stores/project'

// Plain folder without an icon: at tab-bar size a stamped icon would not be visible anyway.
const p = { ...createProject(), icon: null }
await Bun.write(new URL('../public/favicon.svg', import.meta.url).pathname, renderSvg(p, {}, { size: 64, idPrefix: 'fav' }))
