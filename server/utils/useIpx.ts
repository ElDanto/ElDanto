import { createHash } from 'node:crypto'
import { createIPX, ipxHttpStorage } from 'ipx'
import { allowedOptions } from '../lib/images'
import type { H3Event } from 'h3'
import type { IPXStorage } from 'ipx'

/**
 * IPX поверх CMS-картинок: оригинал с S3 качается один раз на диск (`ipx` storage),
 * дальше все размеры и форматы режутся из локальной копии.
 */
export const useIpx = (): { getKey: (event: H3Event) => string, process: (event: H3Event) => Promise<Buffer> } => {
    const { domains, cdn, origin } = useRuntimeConfig().ipx
    // ipx passes these to ofetch, which knows the timeout
    const fetchOptions: RequestInit & { timeout: number } = { timeout: 15_000 }
    const http = ipxHttpStorage({ domains, fetchOptions })
    const sources = useStorage('ipx')
    const pending = new Map<string, Promise<ArrayBuffer | undefined>>()

    async function source(id: string): Promise<ArrayBuffer | undefined> {
        const key = createHash('sha1').update(id).digest('hex')
        const stored = await sources.getItemRaw<Buffer>(key)
        if (stored) return new Uint8Array(stored).buffer

        const running = pending.get(key) ?? (async (): Promise<ArrayBuffer | undefined> => {
            const data = await http.getData(id)
            if (data) await sources.setItemRaw(key, Buffer.from(data))
            return data
        })().finally(() => pending.delete(key))
        pending.set(key, running)
        return running
    }

    const storage: IPXStorage = { name: 'ipx:cms', getMeta: id => http.getMeta(id), getData: source }
    const ipx = createIPX({ storage, httpStorage: storage })

    async function process(event: H3Event): Promise<Buffer> {
        const [modifiers = '', ...segments] = (getRouterParam(event, '_') ?? '').split('/')
        // The reverse proxy can collapse the double slash in the embedded HTTPS URL.
        const src = decodeURIComponent(segments.join('/')).replace(/^https:\/(?!\/)/, 'https://')
        const id = src.startsWith(cdn) ? origin + src.slice(cdn.length) : src
        if (!modifiers || !id) throw createError({ statusCode: 400, statusMessage: 'IPX_BAD_PATH' })

        // Avoid decoding every frame of a full-size animation just to re-encode the same GIF.
        if (modifiers === 'f_gif' && src.startsWith(cdn) && id.endsWith('.gif')) {
            const original = await source(id)
            if (original) {
                const gif = Buffer.from(original)
                if (gif.subarray(0, 3).toString() === 'GIF') {
                    setHeader(event, 'content-type', 'image/gif')
                    return gif
                }
            }
        }

        const options = modifiers === '_'
            ? {}
            : Object.fromEntries(modifiers.split('&').map((pair) => {
                const [key = '', ...values] = pair.split('_')
                return [key, decodeURIComponent(values.join('_'))]
            }))

        if (!allowedOptions(options)) throw createError({ statusCode: 400, statusMessage: 'IPX_BAD_MODIFIERS' })
        const { data, format } = await ipx(id, options).process()
        setHeader(event, 'content-type', format ? `image/${format}` : 'application/octet-stream')
        return Buffer.from(data)
    }

    function getKey(event: H3Event): string {
        // Match the proxy's single slash for internal requests and reuse existing disk entries.
        const path = event.path.split('?')[0]!.replace(/^(\/_ipx\/[^/]+\/https:)\/\//, '$1/')
        return `ipx:${createHash('sha256').update(path).digest('hex')}`
    }

    return { process, getKey }
}
