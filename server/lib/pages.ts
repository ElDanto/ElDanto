import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

interface Page {
    html: string
    created: number
    timing?: string
}

export function publicPage(path: string): boolean {
    return /^\/(ru|en)(?:\/(projects|legal)\/[a-z0-9_-]{1,100})?$/.test(path)
}

export function pageCache(directory: string, fresh: number, stale: number, render: (path: string) => Promise<Page | undefined>): {
    read: (path: string) => Promise<{ page: Page, status: 'hit' | 'miss' | 'stale', refresh?: Promise<unknown> } | undefined>
} {
    const pending = new Map<string, Promise<Page | undefined>>()

    async function update(path: string, file: string): Promise<Page | undefined> {
        const page = await render(path)
        if (!page) return
        // Readers in other Nitro workers must never see a partially written document.
        const temporary = `${file}.${randomUUID()}`
        await mkdir(directory, { recursive: true })
        await writeFile(temporary, JSON.stringify({ created: page.created, html: page.html }))
        await rename(temporary, file)
        return page
    }

    return {
        async read(path) {
            if (!publicPage(path)) return
            const file = join(directory, `${path.slice(1).replaceAll('/', '.')}.json`)
            const page = await readFile(file, 'utf8').then(text => JSON.parse(text) as Page).catch(() => undefined)
            const age = page ? Date.now() - page.created : Infinity
            if (page && age < fresh) return { page, status: 'hit' }

            const refresh = pending.get(path) ?? update(path, file).finally(() => pending.delete(path))
            pending.set(path, refresh)
            if (page && age < fresh + stale) return { page, status: 'stale', refresh }
            // While the CMS is down an old page is better than an error.
            const result = await refresh.catch((error) => {
                if (!page) throw error
                console.error('[pages] serving an old page', error)
                return page
            })
            if (result) return { page: result, status: 'miss' }
        },
    }
}
