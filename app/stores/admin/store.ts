import type { AdminUser } from '#shared/types/admin'

export const useAdminStore = defineStore('admin', () => {
    let revision = 0
    const state = ref<{ user?: AdminUser, error?: string, busy?: boolean }>({})

    const methods = {
        async check() {
            const current = ++revision
            try {
                const user = await $fetch<AdminUser>('/api/admin/me', { retry: 0 })
                if (current !== revision) return
                state.value.user = user
                state.value.error = undefined
            } catch (error) {
                const status = error instanceof Error && 'status' in error ? error.status : undefined
                if (current !== revision) return
                state.value.user = undefined
                state.value.error = status === 401 ? undefined : status === 403 ? 'You need the admin or root role to sign in.' : 'Clarity is unavailable'
            }
        },
        async logout() {
            if (state.value.busy) return
            state.value.busy = true
            try {
                await $fetch('/content/api/auth/logout', { method: 'POST' })
                revision++
                state.value = {}
            } catch {
                state.value.error = 'Could not sign out. Try again.'
            } finally {
                state.value.busy = undefined
            }
        }
    }

    return { state, ...methods }
})
