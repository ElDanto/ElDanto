import { createClient, type Client } from '@crumbleerp/clarity'

/**
 * Серверный аналог useClarity: модуль регистрирует composable только
 * для app-контекста, поэтому в server/ создаём клиент из runtimeConfig.
 * Клиент — лёгкий держатель конфига, мемоизируем на воркер.
 */
export const useClarity = (): Client => {
    const cached = (globalThis as any).__clarityClient as Client | undefined
    if (cached) return cached

    const config = useRuntimeConfig()
    const client = createClient({
        ...(config.public.clarity as object),
        token: (config.clarity as any)?.token,
        // A silent CMS must not hold requests forever.
        fetch: (url, init) => fetch(url, { ...init, signal: init?.signal ?? AbortSignal.timeout(10_000) }),
    })
    ;(globalThis as any).__clarityClient = client
    return client
}
