import cluster from 'node:cluster'
import { publicPage } from '../lib/pages'

export default defineNitroPlugin((app) => {
    // Only one worker has to populate the container's shared cache.
    if (import.meta.dev || cluster.worker?.id !== 1 || !useRuntimeConfig().cache.pages) return

    async function warm(path: string): Promise<void> {
        try {
            const response = await app.localFetch(path)
            if (!response.ok || !response.headers.get('server-timing')?.includes('page;')) {
                console.warn('[warmup] page not cached', path, response.status)
            }
            await response.body?.cancel()
        } catch (error) {
            console.warn('[warmup] page failed', path, error)
        }
    }

    async function start(): Promise<void> {
        await Promise.all(['/ru', '/en'].map(warm))
        const response = await app.localFetch('/api/sitemap')
        if (!response.ok) throw new Error(`Sitemap returned ${response.status}`)
        const entries = await response.json() as { loc: string }[]
        const paths = [...new Set(entries.map(entry => entry.loc).filter(publicPage))]
        for (let index = 0; index < paths.length; index += 2) {
            await Promise.all(paths.slice(index, index + 2).map(warm))
        }
    }

    setImmediate(() => start().catch(error => console.warn('[warmup] sitemap unavailable', error)))
})
