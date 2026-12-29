export default defineEventHandler(event => {
    const auth = event.path.startsWith('/content/api/auth/')
    if (!auth && !import.meta.dev) throw createError({ statusCode: 404 })

    const { base, cookie } = useAdmin(event)
    const target = base + event.path.slice('/content'.length)
    return proxyRequest(event, target, {
        headers: { cookie, authorization: '' },
        fetchOptions: { redirect: 'manual' },
        onResponse: (event, response) => {
            if (!auth) return
            setResponseHeader(event, 'cache-control', 'no-store')
            const session = response.headers.getSetCookie().find(value => value.startsWith('clarity-session='))
            if (!session) return

            const { hostname, protocol } = getRequestURL(event)
            // WebKit ignores Secure cookies on HTTP even on loopback.
            const local = import.meta.dev && protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(hostname)
            let header = session.replace(/;\s*Path=\/content\/?(?=;|$)/i, '; Path=/')
            if (local) header = header.replace(/;\s*Secure(?=;|$)/i, '')
            if (header.startsWith('clarity-session=;')) header += '; Max-Age=0'
            setResponseHeader(event, 'set-cookie', header)
            // The previous /content/ cookie would shadow the root cookie in the iframe.
            deleteCookie(event, 'clarity-session', { path: '/content/' })
        }
    })
})
