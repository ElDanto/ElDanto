import { readFile } from 'node:fs/promises'
import { afterEach, expect, it, vi } from 'vitest'
import { useSatori } from '../server/utils/useSatori'
import type { H3Event } from 'h3'

afterEach(() => vi.unstubAllGlobals())

it('renders a picture with a photo of several megabytes', async () => {
    const png = Buffer.alloc(3_000_000, 1)
    Buffer.from('89504e470d0a1a0a0000000d49484452000001cc000001cc0802000000', 'hex').copy(png)
    const data = await readFile('public/fonts/mono-regular.ttf')
    vi.stubGlobal('fetch', vi.fn(async () => new Response(png)))
    const reduced = vi.fn<(path: string) => Promise<Response>>(async () => new Response('', { status: 403 }))
    vi.stubGlobal('useNitroApp', () => ({ localFetch: reduced }))
    vi.stubGlobal('useFonts', () => ({ load: async () => [{ name: 'CV Mono', data, weight: 400, style: 'normal' }] }))
    vi.stubGlobal('getQuery', () => ({}))
    vi.stubGlobal('getRequestURL', () => new URL('https://cv.example/image.svg'))
    vi.stubGlobal('setHeader', vi.fn())

    const svg = await useSatori({} as H3Event).render('<div style="display:flex"><img src="https://cdn.example/photo.png" width="400" height="500"/><span>text</span></div>')
    expect(String(svg)).toContain(`data:image/png;base64,${png.toString('base64').slice(0, 60)}`)
    expect(String(svg)).not.toContain('cdn.example')
    // resvg leaves an empty place instead of a WebP
    expect(reduced.mock.calls[0]?.[0]).toBe('/_ipx/w_800&f_png/https://cdn.example/photo.png')
}, 10_000)
