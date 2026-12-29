export default defineCachedBinaryHandler(async (event) => {
    const pdf = await useLibreoffice().convert(await useCvDocx(event).cached(), 'pdf')
    setHeader(event, 'Content-Type', 'application/pdf')
    return pdf
}, {
    maxAge: useRuntimeConfig().cache.cv,
    getKey: (event) => `cv:pdf:${getRouterParam(event, 'locale') ?? 'unknown'}`,
})
