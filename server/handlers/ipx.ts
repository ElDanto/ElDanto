import { createHash } from 'node:crypto'

const ipx = useIpx()
const cached = defineCachedBinaryHandler(ipx.process, {
    maxAge: useRuntimeConfig().cache.ipx,
    getKey: event => `ipx:${createHash('sha256').update(event.path.split('?')[0]!).digest('hex')}`,
})

export default defineEventHandler(async (event) => {
    const body = await cached(event)
    setHeader(event, 'cache-control', 'public, max-age=31536000, immutable')
    return body
})
