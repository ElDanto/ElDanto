import { createInjectionState } from '@vueuse/core'
import { computed, proxyRefs } from 'vue'
import { PROJECTS_SEPARATOR } from './const'
import type { ComputedRef } from 'vue'

// The filter is the value of ?tag= typed by hand or picked from the list: "php docker " means both tags
export const [provideProjectsStore, injectProjectsStore] = createInjectionState((items: ComputedRef<ProjectsQuery>, name: string) => {
    const { t } = useI18n()

    const state = useState<{ input?: string, submitted?: boolean, focus?: number }>(`projects-${name}`, () => ({}))

    const methods = {
        find: (word: string): string | undefined => tags.value.find((tag) => tag.toLowerCase() === word.toLowerCase()),
        count(list: ProjectsQuery): Map<string, number> {
            return list.reduce((counts, project) => {
                for (const tag of project.tags ?? []) counts.set(tag, (counts.get(tag) ?? 0) + 1)
                return counts
            }, new Map<string, number>())
        },
        pad: (value: number): string => String(value).padStart(2, '0'),
        type(value?: string): void {
            state.value.input = value?.length ? value : undefined
            state.value.submitted = undefined
        },
        toggle(tag: string): void {
            const selected = active.value.includes(tag) ? active.value.filter((value) => value !== tag) : [...active.value, tag]
            methods.type(selected.map((value) => `${value} `).join(''))
            state.value.focus = Date.now()
        },
        complete(): boolean {
            const tag = partial.value ? menu.value[0]?.tag : undefined
            if (!tag) return false
            methods.toggle(tag)
            return true
        },
        run(): void {
            if (!methods.complete()) state.value.submitted = true
        },
    }

    const text = computed<string>(() => state.value.input ?? '')
    const tags = computed<string[]>(() => [...methods.count(items.value).keys()])
    const words = computed<string[]>(() => text.value.split(PROJECTS_SEPARATOR).filter(Boolean))
    const active = computed<string[]>(() => [...new Set(words.value.map(methods.find).filter((tag): tag is string => !!tag))])
    const partial = computed<string>(() => {
        const last = words.value.at(-1)
        return last && text.value.endsWith(last) && !methods.find(last) ? last : ''
    })
    const sorted = computed<ProjectsQuery>(() => items.value
        .filter((project) => active.value.every((tag) => project.tags?.includes(tag)))
        .sort((a, b) => b.priority - a.priority))
    const counts = computed<Map<string, number>>(() => methods.count(sorted.value))
    const menu = computed<{ tag: string, count: number }[]>(() => [...counts.value]
        .filter(([tag]) => !active.value.includes(tag) && tag.toLowerCase().startsWith(partial.value.toLowerCase()))
        .sort((a, b) => b[1] - a[1])
        .map(([tag, count]) => ({ tag, count })))
    const error = computed<string | undefined>(() => {
        const finished = words.value.filter((word) => word !== partial.value && !methods.find(word))
        const unknown = partial.value && (state.value.submitted || !menu.value.length) ? [...finished, partial.value] : finished
        return unknown.length ? t('labels.tag_missing', { tag: unknown.join(', ') }) : undefined
    })

    return proxyRefs({ items, state, text, tags, active, sorted, counts, partial, error, menu, ...methods })
})

export function useProjectsStore(): ReturnType<typeof provideProjectsStore> {
    const store = injectProjectsStore()
    if (!store) throw new Error('Projects controls require a Projects provider')
    return store
}
