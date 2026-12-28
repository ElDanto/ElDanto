import type { AdminUser } from '../../shared/types/admin'
import type { H3Event } from 'h3'

interface Admin {
    base: string
    cookie: string
    authorize: () => Promise<AdminUser>
}

export function useAdmin(event: H3Event): Admin {
    const config = useRuntimeConfig()
    const base = (config.adminCmsUrl || config.public.clarity.endpoint).replace(/\/$/, '')
    const session = getCookie(event, 'clarity-session')
    const cookie = session ? `clarity-session=${encodeURIComponent(session)}` : ''
    return {
        base, cookie,
        async authorize() {
            if (!session) throw createError({ statusCode: 401 })
            const user = await $fetch<AdminUser>(`${base}/api/auth/me`, {
                headers: { cookie },
                retry: 0, timeout: 5000, redirect: 'error',
            }).catch(error => {
                const status = error.response?.status
                throw createError({ statusCode: status === 401 || status === 403 ? status : 502 })
            })
            if (user?.role !== 'admin' && user?.role !== 'root') throw createError({ statusCode: 403 })
            return { id: user.id, username: user.username, role: user.role }
        }
    }
}
