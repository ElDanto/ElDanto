export default defineNitroPlugin(nitro => {
    const flow = useRequestFlow()
    if (!flow.enabled) return
    let running: Promise<void> | undefined
    const sync = () => {
        running ??= flow.sync().catch(() => {
            console.warn('[requests] Flow sync unavailable')
        }).finally(() => { running = undefined })
    }
    sync()
    const timer = setInterval(sync, 30000)
    nitro.hooks.hook('close', async () => {
        clearInterval(timer)
        await running
    })
})
