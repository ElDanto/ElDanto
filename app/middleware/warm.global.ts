import { useCmsStore } from '~/stores/cms'

// Markdown renders every tag with a component of its own, and each of them is a separate file
const PROSE = ['ProseP', 'ProseA', 'ProseStrong', 'ProseEm', 'ProseUl', 'ProseOl', 'ProseLi', 'ProseH2', 'ProseH3', 'ProseCode', 'ProseCodeIcon', 'ProsePre']

// The browser shows a still picture of the old page from the start of a page transition until the new page is ready.
// Everything slow happens here, before that, while the old page is alive and the loading bar moves.
export default defineNuxtRouteMiddleware(async (to, from) => {
    if (import.meta.server || useNuxtApp().isHydrating || to.path === from.path) return
    const [page] = String(to.name).split('___')
    if (!page || page.startsWith('admin') || !to.matched.length) return

    const id = to.params.id?.toString() ?? ''
    const cmsStore = useCmsStore()
    const blocks: Record<string, () => void> = {
        'index': () => { cmsStore.profile(); cmsStore.experience(); cmsStore.projects() },
        'projects-id': () => { cmsStore.project(id); cmsStore.readme(id); cmsStore.about(id); cmsStore.screenshots(id); cmsStore.projects() },
        'legal-id': () => { cmsStore.legal(id) },
    }
    await Promise.all([
        preloadRouteComponents(to.path),
        page === 'index' ? undefined : preloadComponents(PROSE),
        cmsStore.warm(to.path.split('/')[1] ?? '', () => { cmsStore.summary(); cmsStore.footer(); blocks[page]?.() }),
    ]).catch(() => undefined)
})
