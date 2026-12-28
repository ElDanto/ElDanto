import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAdmin } from '../server/utils/useAdmin'

const authorize = (session?: string) => {
    vi.stubGlobal('getCookie', () => session)
    vi.stubGlobal('createError', (error: unknown) => error)
    vi.stubGlobal('useRuntimeConfig', () => ({ adminCmsUrl: 'http://clarity:3000/content/' }))
    return useAdmin({} as Parameters<typeof useAdmin>[0]).authorize()
}

describe('admin authorization', () => {
    afterEach(() => { vi.unstubAllGlobals() })

    it('rejects a missing session without contacting Clarity', async () => {
        const fetch = vi.fn()
        vi.stubGlobal('$fetch', fetch)
        await expect(authorize()).rejects.toMatchObject({ statusCode: 401 })
        expect(fetch).not.toHaveBeenCalled()
    })

    it('uses the public Clarity endpoint when the internal URL is unset', async () => {
        vi.stubGlobal('useRuntimeConfig', () => ({
            adminCmsUrl: '', public: { clarity: { endpoint: 'https://cv.xlsft.com/content/' } }
        }))
        vi.stubGlobal('getCookie', () => 'session')
        const fetch = vi.fn().mockResolvedValue({ id: '1', username: 'user', role: 'admin' })
        vi.stubGlobal('$fetch', fetch)
        const admin = useAdmin({} as Parameters<typeof useAdmin>[0])
        await admin.authorize()
        expect(admin.base).toBe('https://cv.xlsft.com/content')
        expect(fetch).toHaveBeenCalledWith('https://cv.xlsft.com/content/api/auth/me', expect.objectContaining({
            headers: { cookie: 'clarity-session=session' }
        }))
    })

    it.each(['admin', 'root'])('checks the current %s role on every request', async role => {
        const user = { id: '1', username: 'demo', role }
        const fetch = vi.fn().mockResolvedValueOnce(user).mockResolvedValueOnce({ ...user, role: 'moderator' })
        vi.stubGlobal('$fetch', fetch)
        await expect(authorize('session')).resolves.toEqual(user)
        expect(fetch).toHaveBeenCalledWith('http://clarity:3000/content/api/auth/me', expect.objectContaining({
            headers: { cookie: 'clarity-session=session' }, redirect: 'error'
        }))
        await expect(authorize('session')).rejects.toMatchObject({ statusCode: 403 })
    })

    it.each([[401, 401], [403, 403], [500, 502]])('handles Clarity status %i', async (status, statusCode) => {
        vi.stubGlobal('$fetch', vi.fn().mockRejectedValue({ response: { status } }))
        await expect(authorize('expired')).rejects.toEqual({ statusCode })
    })
})
