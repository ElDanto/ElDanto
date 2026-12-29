import type { AssistantBlockType, AssistantImage, AssistantList, AssistantQuery } from './types'
import { blur } from '~/lib/blur'

export const useAssistantStore = defineStore('assistant', () => {
    const { t, locale } = useI18n()
    const theme = useColorMode()
    const config = useRuntimeConfig().public
    const enabled = !!config.assistant
    // the chat takes messages for the candidate, otherwise the contact buttons lead straight to him
    const requests = enabled && !!config.assistantRequests

    const downloads = ref<Record<string, boolean>>({})
    const open = ref<boolean>()
    // the chat stays mounted after the first opening, otherwise closing has nothing to animate
    const used = ref<boolean>()
    const pending = ref<string | undefined>()

    const methods = {
        ask(text?: string): void {
            pending.value = text?.length ? text : undefined
            blur()
            used.value = true
            open.value = true
        },
        // the chat is a large chunk of its own: starts loading when a visitor reaches for the button
        prepare(): void {
            void import('~/components/assistant/Assistant.vue')
        },
        parse<T>(value: unknown): T | undefined {
            if (typeof value === 'string') {
                try { return methods.parse<T>(JSON.parse(value)) } catch { return undefined }
            }
            if (Array.isArray(value)) return methods.parse<T>((value as { type?: string, text?: string }[]).find((part) => part.type === 'text')?.text)
            const record = value as { structuredContent?: T, content?: { type?: string, text?: string }[] } | undefined
            if (record?.structuredContent) return record.structuredContent
            if (Array.isArray(record?.content)) return methods.parse<T>(record.content.find((part) => part.type === 'text')?.text)
            return (value ?? undefined) as T | undefined
        },
        args<T extends object>(input: unknown, output: unknown): Partial<T> {
            return { ...(input && typeof input === 'object' ? input : {}), ...methods.parse<T>(output) }
        },
        async block<T>(type: AssistantBlockType, query?: AssistantQuery & AssistantList<T>): Promise<AssistantList<T> | undefined> {
            if (!query || query.error) return undefined
            if (query.items ?? query.groups) return query
            return await $fetch<AssistantList<T>>('/api/assistant/block', {
                query: { type, locale: query.locale ?? locale.value, ids: (query.id ? [query.id] : query.ids)?.join(','), tag: query.tag, company: query.company },
            })
        },
        image(value?: AssistantImage): string | undefined {
            return typeof value === 'string' ? value : value?.[theme.value as 'dark' | 'light'] ?? value?.dark
        },
        date(value?: string): string {
            return value ? new Intl.DateTimeFormat(locale.value, { month: 'short', year: 'numeric' }).format(new Date(value)) : t('ai.blocks.now')
        },
        host: bare,
        domain(url: string): string {
            try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
        },
        project(id: string): void {
            window.open(`/${locale.value}/projects/${id}`, '_blank')
        },
    }

    return { enabled, requests, open, used, pending, downloads, ...methods }
})
