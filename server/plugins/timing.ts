import { createPageTiming } from '../../shared/utils/timing'

declare module 'h3' {
    interface H3EventContext {
        pageTiming?: ReturnType<typeof createPageTiming>
    }
}

export default defineNitroPlugin((app) => {
    app.hooks.hook('request', (event) => {
        if (/^\/(ru|en)(?:[/?]|$)/.test(event.path)) event.context.pageTiming = createPageTiming()
    })
    app.hooks.hook('beforeResponse', (event) => {
        const timing = event.context.pageTiming
        if (timing && !getResponseHeader(event, 'server-timing')) {
            setResponseHeader(event, 'server-timing', timing.header())
        }
    })
})
