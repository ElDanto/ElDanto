import type { RouterConfig } from '@nuxt/schema'

// Nuxt scrolls a frame after the new page is shown, and html scrolls smoothly, so going back opened the top of the page and rode down.
// Here the page takes its place before the transition shows it.
export default {
    scrollBehavior(to, from, saved) {
        const position = saved ?? (to.hash ? { el: to.hash, top: 16 } : { left: 0, top: 0 })
        if (to.path === from.path) return to.hash ? { ...position, behavior: 'smooth' } : from.hash ? position : false
        if (!from.matched.length) return { ...position, behavior: 'instant' }
        const nuxtApp = useNuxtApp()
        return new Promise((resolve) => {
            nuxtApp.hooks.hookOnce('page:finish', () => resolve(useRouter().currentRoute.value.fullPath === to.fullPath && { ...position, behavior: 'instant' }))
        })
    },
} satisfies RouterConfig
