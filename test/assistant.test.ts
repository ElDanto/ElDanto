import { afterEach, expect, it, vi } from 'vitest'
import { activeTools, useTools } from '../server/utils/useAssistantTools'

// auto-imported on the server and read while the module loads
vi.hoisted(() => { Object.assign(globalThis, { CMS_SCHEMA: '' }) })

const configure = (assistantRequests: boolean): void => {
    vi.stubGlobal('useRuntimeConfig', () => ({ public: { assistantRequests } }))
}
const requests = ['submit_request', 'update_request']

afterEach(() => { vi.unstubAllGlobals() })

it('gives the model no way to store a visitor while requests are off', () => {
    configure(false)
    const tools = useTools({ locale: 'ru', session: 's1' })
    expect(activeTools().map(({ name }) => name)).toContain('show_contacts')
    expect(Object.keys(tools.build()).filter(name => requests.includes(name))).toEqual([])
    expect(tools.describe('native')).not.toMatch(/submit_request|update_request/)
    expect(tools.describe('mcp')).not.toMatch(/submit_request|update_request/)
})

it('takes requests when they are on', () => {
    configure(true)
    expect(Object.keys(useTools({ locale: 'ru', session: 's1' }).build())).toEqual(expect.arrayContaining(requests))
})
