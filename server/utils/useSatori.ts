import { renderAsync } from '@resvg/resvg-js'
import satori from 'satori'
import { html } from 'satori-html'
import { pictureWidth } from '../lib/images'
import type { H3Event } from 'h3'

const sniffImageType = (buffer: Buffer) => {
    if (buffer[0] === 0xff && buffer[1] === 0xd8) return 'image/jpeg'
    if (buffer.subarray(0, 4).toString('hex') === '89504e47') return 'image/png'
    if (buffer.subarray(0, 3).toString('ascii') === 'GIF') return 'image/gif'
    if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp'
    if (/^\s*(<\?xml|<svg)/.test(buffer.subarray(0, 100).toString('utf8'))) return 'image/svg+xml'
    return undefined
}

export interface FetchedImage { buffer: Buffer, type: string }

const images = ((globalThis as any).__serverImages ??= new Map<string, Promise<FetchedImage>>()) as Map<string, Promise<FetchedImage>>

export const fetchImage = (src: string): Promise<FetchedImage> => {
    const cached = images.get(src)
    if (cached) return cached
    const promise = (async () => {
        // A photo of any size arrives here already reduced; hosts unknown to IPX are asked directly.
        // PNG and not WebP: resvg leaves an empty place instead of a WebP.
        const small = await useNitroApp().localFetch(`/_ipx/w_800&f_png/${src}`).catch(() => undefined)
        const response = small?.ok ? small : await fetch(src, { signal: AbortSignal.timeout(10_000) })
        if (!response.ok) throw createError({ status: 502, message: `Image fetch failed (${response.status}): ${src}` })
        const buffer = Buffer.from(await response.arrayBuffer())
        const type = sniffImageType(buffer) ?? response.headers.get('content-type') ?? 'application/octet-stream'
        return { buffer, type }
    })()
    promise.catch(() => images.delete(src))
    if (images.size >= 100) images.delete(images.keys().next().value!)
    images.set(src, promise)
    return promise
}

const loadImage = async (src: string) => {
    const { buffer, type } = await fetchImage(src)
    return `data:${type};base64,${buffer.toString('base64')}`
}

interface Node { type?: string, props?: { src?: string, children?: unknown } }

// The photo goes into the parsed tree: as a part of the markup a file of a megabyte hangs the html parser for good.
const inlineImages = async (value: unknown): Promise<void> => {
    if (Array.isArray(value)) {
        await Promise.all(value.map(inlineImages))
        return
    }
    const { type, props } = (value && typeof value === 'object' ? value : {}) as Node
    if (type === 'img' && props?.src?.startsWith('http')) props.src = await loadImage(props.src)
    await (props?.children ? inlineImages(props.children) : undefined)
}

export const useTiming = (event: H3Event): <T>(name: string, run: () => Promise<T> | T) => Promise<T> => {
    const marks: string[] = []
    return async <T>(name: string, run: () => Promise<T> | T): Promise<T> => {
        const start = performance.now()
        try { return await run() }
        finally {
            marks.push(`${name};dur=${(performance.now() - start).toFixed(1)}`)
            setHeader(event, 'Server-Timing', marks.join(', '))
        }
    }
}

export const useSatori = (event: H3Event, timing = useTiming(event)): { render: (string: string) => Promise<string | Buffer> } => {
    const fonts = useFonts()

    async function render(string: string): Promise<string | Buffer> {
        const query = getQuery(event)
        const width = pictureWidth(query.width)
        const url = getRequestURL(event)

        const format = (url.pathname.split('.')?.[1] ?? 'png') as 'svg' | 'png'
        if (!['png', 'svg'].includes(format)) throw createError({ status: 404 })

        const tree = html(string.trim().replace(/<\/?strong>/g, ''))
        const [loaded] = await Promise.all([
            timing('fonts', fonts.load),
            timing('images', () => inlineImages(tree))
        ])
        const svg = await timing('satori', () => satori(tree as any, { width: 1200, fonts: loaded }))
        if (format === 'svg') {
            setHeader(event, 'Content-Type', 'image/svg+xml')
            return svg
        }
        const png = await timing('resvg', async () => (await renderAsync(svg, {
            background: 'rgba(0, 0, 0, 0)',
            fitTo: { mode: 'width', value: width },
            font: { loadSystemFonts: false }, // satori уже превратил текст в контуры
        })).asPng())
        setHeader(event, 'Content-Type', 'image/png')
        return png
    }

    return { render }
}
