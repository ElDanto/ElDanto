import { afterEach, expect, it, vi } from 'vitest'
import { useIpx } from '../server/utils/useIpx'
import type { H3Event } from 'h3'

const getData = vi.hoisted(() => vi.fn())
vi.mock('ipx', () => ({ ipxHttpStorage: () => ({ getData }), createIPX: vi.fn() }))

afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
})

it.each(['https://', 'https:/'])('serves original GIF bytes through the %s image path', async (scheme) => {
    const cdn = 'https://cdn.example/assets/'
    const origin = 'https://storage.example/assets/'
    const gif = Buffer.from('GIF89a')
    getData.mockResolvedValue(gif)
    vi.stubGlobal('useRuntimeConfig', () => ({ ipx: { cdn, origin } }))
    vi.stubGlobal('useStorage', () => ({ getItemRaw: vi.fn(), setItemRaw: vi.fn() }))
    vi.stubGlobal('getRouterParam', () => `f_gif/${scheme}cdn.example/assets/layers.gif`)
    const header = vi.fn()
    vi.stubGlobal('setHeader', header)
    const event = {} as H3Event

    expect(await useIpx().process(event)).toEqual(gif)
    expect(getData).toHaveBeenCalledWith(`${origin }layers.gif`)
    expect(header).toHaveBeenCalledWith(event, 'content-type', 'image/gif')
})

it('shares the warmup and proxy cache key without merging sizes or source paths', () => {
    vi.stubGlobal('useRuntimeConfig', () => ({ ipx: {} }))
    vi.stubGlobal('useStorage', () => ({}))
    const { getKey } = useIpx()
    const key = (path: string): string => getKey({ path } as H3Event)
    const url = '/_ipx/w_640&f_webp/https://cdn.example/assets/shot.png'
    expect(key(url)).toBe(key(url.replace('https://', 'https:/')))
    expect(key(url)).not.toBe(key(url.replace('640', '1280')))
    expect(key(url)).not.toBe(key(url.replace('assets/', 'assets//')))
})
