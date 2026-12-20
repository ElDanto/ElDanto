import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { pageCache, publicPage } from '../server/lib/pages'

let directory: string

beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'cv-test-'))
    vi.useFakeTimers({ toFake: ['Date'] })
})

afterEach(async () => {
    vi.useRealTimers()
    await rm(directory, { recursive: true, force: true })
})

it('only accepts canonical public documents', () => {
    for (const path of ['/ru', '/en/projects/clarity', '/ru/legal/privacy']) expect(publicPage(path)).toBe(true)
    for (const path of ['/', '/ru?preview', '/api/chat', '/content', '/en/projects/../x', '/ru/_payload.json', '/ru/projects/%2F']) {
        expect(publicPage(path)).toBe(false)
    }
})

it('shares documents across workers without sharing locale or render timing', async () => {
    const render = vi.fn(async (path: string) => ({ html: path, created: Date.now(), timing: 'ssr;dur=20' }))
    const first = pageCache(directory, 100, 500, render)
    const second = pageCache(directory, 100, 500, render)
    expect((await first.read('/ru'))?.status).toBe('miss')
    const hit = await second.read('/ru')
    expect(hit?.status).toBe('hit')
    expect(hit?.page.timing).toBeUndefined()
    expect((await second.read('/en'))?.page.html).toBe('/en')
    expect(render).toHaveBeenCalledTimes(2)
})

it('serves stale HTML during revalidation and bounds its lifetime on failures', async () => {
    let html: string | undefined = 'old'
    const cache = pageCache(directory, 100, 500, async () => html ? { html, created: Date.now() } : undefined)
    await cache.read('/ru')
    vi.advanceTimersByTime(101)
    html = 'new'
    const stale = await cache.read('/ru')
    expect(stale?.status).toBe('stale')
    expect(stale?.page.html).toBe('old')
    await stale?.refresh
    expect((await cache.read('/ru'))?.page.html).toBe('new')
    html = undefined
    vi.advanceTimersByTime(601)
    expect(await cache.read('/ru')).toBeUndefined()
    html = 'recovered'
    expect((await cache.read('/ru'))?.page.html).toBe('recovered')
})

it('keeps serving an old page while rendering fails', async () => {
    const render = vi.fn(async () => ({ html: 'old', created: Date.now() }))
    const cache = pageCache(directory, 100, 500, render)
    render.mockRejectedValueOnce(new Error('down'))
    await expect(cache.read('/ru')).rejects.toThrow('down')
    await cache.read('/ru')
    vi.advanceTimersByTime(10_000)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render.mockRejectedValue(new Error('down'))
    expect((await cache.read('/ru'))?.page.html).toBe('old')
    vi.mocked(console.error).mockRestore()
})
