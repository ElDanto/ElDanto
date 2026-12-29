import { afterEach, expect, it, vi } from 'vitest'
import { computed, createSSRApp, defineComponent, h, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { provideProjectsStore, useProjectsStore } from '../app/stores/projects/store'

afterEach(() => { vi.unstubAllGlobals() })

it('keeps the outgoing grid and its filters intact while the project page mounts', async () => {
    vi.stubGlobal('useI18n', () => ({ t: (key: string) => key }))
    const states = new Map<string, unknown>()
    vi.stubGlobal('useState', (key: string, init: () => object) => states.get(key) ?? states.set(key, ref(init())).get(key))
    const items: ProjectsQuery = ['one', 'two'].map(id => ({
        id, name: id, tags: [id], priority: 1, logo: {}, description: id, repo: id, accent: '#000',
    }))
    const stores: ReturnType<typeof useProjectsStore>[] = []
    const controls = defineComponent(() => {
        const store = useProjectsStore()
        stores.push(store)
        if (stores.length === 1) store.toggle('one')
        return () => h('div', store.sorted.map(item => item.id))
    })
    const grid = (exclude?: string) => defineComponent(() => {
        provideProjectsStore(computed<ProjectsQuery>(() => items.filter(item => item.id !== exclude)), exclude ?? 'all')
        return () => h(controls)
    })
    const app = createSSRApp({ render: () => [h(grid()), h(grid('one'))] })
    await renderToString(app)
    expect(stores.map(store => store.sorted.map(item => item.id))).toEqual([['one'], ['two']])
    expect(stores[0]?.items).toHaveLength(2)
    expect(stores[1]?.active).toEqual([])
})
