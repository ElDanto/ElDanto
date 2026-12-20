import { join } from 'node:path'
import { criticalStyles } from '../lib/critical'
import { pageCache, publicPage } from '../lib/pages'

const config = useRuntimeConfig()
const host = new URL(config.public.site.url).host
let stylesheet: string | undefined
const pages = pageCache(join('.data', 'cv-pages', config.app.buildId), config.cache.pages * 1000, config.cache.stale * 1000, async (path) => {
    // Render an anonymous document. Never forward the original query, cookies or proxy headers.
    const rendering = { cmsFailed: false }
    const response = await useNitroApp().localFetch(path, {
        context: { _platform: { renderingPage: rendering } },
        headers: { host, 'x-forwarded-proto': 'https', accept: 'text/html' },
    })
    if (rendering.cmsFailed) throw new Error('CMS is unavailable')
    if (response.status !== 200 || !response.headers.get('content-type')?.startsWith('text/html')) return
    if (response.headers.getSetCookie().some(cookie => !cookie.startsWith('i18n_redirected='))) return
    let html = await response.text()
    if (!html.includes('id="__NUXT_DATA__"') || !html.includes('<h1')) return
    const sheet = /<link rel="stylesheet" href="(\/_nuxt\/[\w.-]+\.css)"/.exec(html)?.[1]
    if (sheet) {
        try {
            stylesheet ??= await $fetch<string>(sheet, { responseType: 'text' })
            html = criticalStyles(html, stylesheet)
        } catch (error) {
            console.warn('[pages] retaining blocking stylesheet', error)
        }
    }
    return { html, created: Date.now(), timing: response.headers.get('server-timing') ?? undefined }
})

export default defineEventHandler(async (event) => {
    if (import.meta.dev || event.context.renderingPage || !config.cache.pages || !publicPage(event.path)) return
    if (!['GET', 'HEAD'].includes(event.method) || getRequestHeader(event, 'authorization')) return

    const start = performance.now()
    const result = await pages.read(event.path).catch(error => {
        console.error('[pages] cache unavailable', error)
    })
    if (!result) return
    if (result.refresh) event.waitUntil(result.refresh.catch(error => console.error('[pages] refresh failed', error)))

    // Send only build-owned assets. Keep final Link headers for proxies without 103 support.
    const sheet = /<link rel="stylesheet" href="(\/_nuxt\/[\w.-]+\.css)"/.exec(result.page.html)?.[1]
    const links = sheet ? [`<${sheet}>; rel=preload; as=style; crossorigin`] : []
    for (const font of result.page.html.matchAll(/<link rel="preload" as="font" [^>]*href="(\/_nuxt\/[\w.-]+\.woff2)"/g)) {
        links.push(`<${font[1]}>; rel=preload; as=font; type="font/woff2"; crossorigin`)
    }
    if (links.length) {
        if (event.method === 'GET') event.node.res.writeEarlyHints?.({ link: links })
        for (const link of links) appendResponseHeader(event, 'link', link)
    }

    const locale = event.path.slice(1, 3)
    if (getCookie(event, 'i18n_redirected') !== locale) {
        setCookie(event, 'i18n_redirected', locale, { path: '/', sameSite: 'lax', maxAge: 31536000 })
    }
    const timing = `page;desc="${result.status}";dur=${(performance.now() - start).toFixed(1)}`
    setResponseHeader(event, 'server-timing', [timing, result.page.timing].filter(Boolean).join(', '))
    const etag = `W/"${config.app.buildId}-${result.page.created}"`
    const remaining = Math.floor(config.cache.pages - (Date.now() - result.page.created) / 1000)
    const ttl = Math.max(0, Math.min(30, remaining))
    setResponseHeader(event, 'cache-control', `private, max-age=${ttl}, must-revalidate`)
    setResponseHeader(event, 'etag', etag)
    if (getRequestHeader(event, 'if-none-match')?.split(/,\s*/).includes(etag)) {
        setResponseStatus(event, 304)
        return sendNoContent(event, 304)
    }
    setResponseHeader(event, 'content-type', 'text/html; charset=utf-8')
    return result.page.html
})
