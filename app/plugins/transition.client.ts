const LIMIT_MS = 400

// While a page transition waits for the new page, the browser shows a still picture of the old one
export default defineNuxtPlugin((nuxtApp) => {
    const router = useRouter()
    let transition: ViewTransition | undefined

    // The language changes together with the page: this guard runs when the picture is already taken.
    // Otherwise the menu switches first and the text of the page a moment later.
    router.beforeResolve(() => nuxtApp.$i18n.finalizePendingLocaleChange())

    // Nuxt does not release the picture when a visitor changes their mind half way, and the screen freezes for four seconds
    router.afterEach((_to, _from, failure) => { if (failure) transition?.skipTransition() })
    nuxtApp.hook('page:view-transition:start', (started) => {
        transition = started
        const timer = setTimeout(() => started.skipTransition(), LIMIT_MS)
        void started.updateCallbackDone.catch(() => undefined).finally(() => clearTimeout(timer))
    })
})
