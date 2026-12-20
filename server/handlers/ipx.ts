const ipx = useIpx()
const cached = defineCachedBinaryHandler(ipx.process, {
    maxAge: useRuntimeConfig().cache.ipx,
    getKey: ipx.getKey,
})

export default defineEventHandler(async (event) => {
    const body = await cached(event)
    setHeader(event, 'cache-control', 'public, max-age=31536000, immutable')
    return body
})
