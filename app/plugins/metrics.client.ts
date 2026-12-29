type Metrika = ((id: number, method: string, ...args: unknown[]) => void) & {
    a?: unknown[][]
    l?: number
}

export default defineNuxtPlugin((nuxtApp) => {
    if (import.meta.dev || useRoute().path.startsWith('/admin')) return

    const { yandex, gtag } = useRuntimeConfig().public.metrics
    if (!yandex && !gtag) return
    const { initialize } = useGtag()
    const router = useRouter()
    const controller = new AbortController()

    function start(): void {
        controller.abort()
        if (gtag) nuxtApp.runWithContext(() => initialize())
        if (!yandex) return
        const client = window as Window & { ym?: Metrika }
        const queue: Metrika = (...args) => { (queue.a ??= []).push(args) }
        queue.l = Date.now()
        client.ym ??= queue
        client.ym(yandex, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false })
        router.afterEach((to, from, failure) => {
            if (!failure && to.fullPath !== from.fullPath) client.ym?.(yandex, 'hit', to.fullPath, { referer: from.fullPath })
        })
        nuxtApp.runWithContext(() => {
            useHead({ script: [{ src: '/vendor/metrika/tag.js', async: true }] })
        })
    }

    for (const event of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
        window.addEventListener(event, start, { passive: true, signal: controller.signal })
    }
})
