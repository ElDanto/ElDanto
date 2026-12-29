<script setup lang="ts">
    import { useChat } from '@ai-sdk/vue'
    import { useLocalStorage } from '@vueuse/core'
    import { DefaultChatTransport, getToolName, isReasoningUIPart, isTextUIPart, isToolUIPart, type UIMessage } from 'ai'
    import type { Component } from 'vue'
    import { uuid } from '~/lib/uuid'
    import { ASSISTANT_SEND_WINDOW, ASSISTANT_STORE_LIMIT, ASSISTANT_TOOLS, useAssistantStore, type AssistantTool } from '~/stores/assistant'

    const { t, locale } = useI18n()
    const assistantStore = useAssistantStore()

    const blocks: Record<AssistantTool, Component> = {
        show_experience: resolveComponent('AssistantExperience') as Component,
        show_projects: resolveComponent('AssistantProjects') as Component,
        show_project: resolveComponent('AssistantProject') as Component,
        show_repos: resolveComponent('AssistantRepos') as Component,
        show_skills: resolveComponent('AssistantSkills') as Component,
        show_contacts: resolveComponent('AssistantContacts') as Component,
        show_downloads: resolveComponent('AssistantDownloads') as Component,
        match_vacancy: resolveComponent('AssistantMatch') as Component,
        web_search: resolveComponent('AssistantSources') as Component,
        submit_request: resolveComponent('AssistantRequest') as Component,
        update_request: resolveComponent('AssistantRequest') as Component,
    }

    const session = useLocalStorage<string>('assistant:session', uuid())
    const stored = useLocalStorage<UIMessage[]>('assistant:messages', [])

    const { messages: history, status, error, sendMessage, regenerate, clearError, stop } = useChat<UIMessage>({
        messages: stored.value,
        throttle: 50,
        transport: new DefaultChatTransport({
            api: '/api/chat',
            prepareSendMessagesRequest: ({ messages }) => ({
                body: { sessionId: session.value, locale: locale.value, messages: messages.slice(-ASSISTANT_SEND_WINDOW) },
            }),
        }),
        onError: (cause) => console.error(cause),
    })

    const chips = ['ai.chips.about', 'ai.chips.experience', 'ai.chips.projects', 'ai.chips.contact']

    const state = ref<{ input?: string }>({})
    // messages from the last visit are already in place, only new ones rise
    const known = new Set<string>(['greeting', ...stored.value.map((message) => message.id)])

    const methods = {
        tool(part: Parameters<typeof getToolName>[0]): AssistantTool | undefined {
            const named = ASSISTANT_TOOLS.find((name) => getToolName(part).endsWith(name))
            if (named) return named
            const code = (part as { input?: { code?: unknown } }).input?.code
            return typeof code === 'string' ? new RegExp(`tools\\.cv\\.(${ASSISTANT_TOOLS.join('|')})\\b`).exec(code)?.[1] as AssistantTool | undefined : undefined
        },
        reset(): void {
            stop()
            clearError()
            history.value = []
            stored.value = []
            session.value = uuid()
        },
        send(text: string): void {
            const value = text.trim()
            if (!value || status.value === 'streaming' || status.value === 'submitted') return
            sendMessage({ text: value.slice(0, 1000) })
        },
        submit(): void {
            methods.send(state.value.input ?? '')
            state.value.input = undefined
        },
        feed(): UIMessage[] {
            const greeting: UIMessage = { id: 'greeting', role: 'assistant', parts: [{ type: 'text', text: t('ai.greeting') }] }
            if (!error.value || status.value !== 'error') return [greeting, ...history.value]
            const message = error.value.message
            const text = /unavailable|503/i.test(message) ? t('ai.errors.unavailable') : /too many|429/i.test(message) ? t('ai.errors.rate_limit') : t('ai.errors.generic')
            return [greeting, ...history.value, { id: 'error', role: 'assistant', parts: [{ type: 'text', text }] }]
        },
        start(): void {
            const text = assistantStore.pending
            assistantStore.pending = undefined
            if (!text) return
            const last = [...history.value].reverse().find((message) => message.role === 'user')?.parts.find(isTextUIPart)?.text
            if (last !== text || history.value.at(-1)?.role === 'user') methods.send(text)
        },
        visible(message: UIMessage): boolean {
            return message.parts.some((part) => (isTextUIPart(part) && !!part.text) || (isToolUIPart(part) && !!methods.tool(part)))
        },
    }

    watch(() => [status.value, history.value.length] as const, ([value]) => {
        if (value === 'streaming' || value === 'submitted') return
        stored.value = history.value.slice(-ASSISTANT_STORE_LIMIT)
    }, { flush: 'post' })

    watch(() => assistantStore.open, (open) => { if (open) methods.start() }, { immediate: true })
</script>

<template>
    <NuxtSlideover v-model:open="assistantStore.open" :title="t('ai.title')" :description="t('ai.title')" :transition="false" :ui="{ overlay: 'data-[state=closed]:animate-overlay-out data-[state=open]:animate-overlay-in', content: 'max-w-xl data-[state=closed]:animate-drawer-out data-[state=open]:animate-drawer-in' }">
        <template #content>
            <div class="flex h-full min-h-0 flex-col gap-2 bg-ornament p-3">
                <header class="cut cut-row flex shrink-0 items-center gap-2.5 bg-panel p-2 pl-4.5" data-cut="tl">
                    <p class="mr-auto min-w-0 truncate"><b>{{ t('ai.title') }}</b> <span class="ml-1 text-dimmed">POST /chat</span></p>
                    <button v-if="history.length" type="button" class="text-dimmed hover:text-key" @click="methods.reset">{{ t('ai.reset') }}</button>
                    <NuxtButton square color="neutral" variant="soft" icon="mingcute:close-line" :aria-label="t('labels.close')" @click="assistantStore.open = undefined"/>
                </header>
                <NuxtChatPalette class="min-h-0 grow p-0" :ui="{ prompt: 'border-t-0 p-0', content: 'p-0' }">
                    <NuxtChatMessages
                        :messages="methods.feed()" :status="status" class="px-0 py-2"
                        :assistant="{ variant: 'naked' }"
                        :user="{ variant: 'naked', side: 'right' }"
                        :ui="{ viewport: 'data-[state=open]:animate-detail data-[state=closed]:hidden' }"
                    >
                        <template #indicator>
                            <div class="flex min-h-6 items-center"><NuxtChatShimmer :text="t('ai.working')"/></div>
                        </template>
                        <template #content="{ message }">
                            <template v-for="(part, index) in message.parts" :key="`${message.id}-${part.type}-${index}`">
                                <template v-if="isReasoningUIPart(part)"/>
                                <template v-else-if="isToolUIPart(part)">
                                    <component
                                        :is="blocks[methods.tool(part)!]"
                                        v-if="methods.tool(part) && part.state !== 'output-error'"
                                        class="my-2.5 first:mt-0"
                                        :input="part.input"
                                        :output="part.state === 'output-available' ? part.output : undefined"
                                        :loading="part.state !== 'output-available'"
                                        :status="t(`ai.tools.${methods.tool(part)}`)"
                                    />
                                </template>
                                <div
                                    v-else-if="isTextUIPart(part) && part.text"
                                    class="cut cut-small w-fit max-w-full px-4.5 py-2.5"
                                    :class="[message.role === 'user' ? 'bg-accent text-white' : 'bg-panel', message.id === 'error' && 'text-number', !known.has(message.id) && 'animate-rise']"
                                    :data-cut="message.role === 'user' ? 'bl' : 'br'"
                                >
                                    <MDC :value="part.text" :cache-key="`${message.id}-${index}`" class="md"/>
                                </div>
                            </template>
                            <div v-if="status === 'streaming' && message.id === history.at(-1)?.id && !methods.visible(message)" class="flex min-h-6 items-center"><NuxtChatShimmer :text="t('ai.working')"/></div>
                            <div v-if="message.id === 'error'" class="mt-3 flex flex-col gap-3">
                                <div data-cut="br"><NuxtButton class="corner-icon" @click="regenerate()">{{ t('ai.errors.retry') }}</NuxtButton></div>
                                <AssistantContacts :output="{ block: 'contacts', shown: true, locale }" :status="t('ai.tools.show_contacts')"/>
                            </div>
                            <div v-if="message.id === 'greeting' && !history.length" data-cut="br" class="mt-2.5 flex flex-wrap gap-2">
                                <button v-for="chip in chips" :key="chip" type="button" class="corner bg-panel px-4 py-1 hover:text-key active:scale-97" @click="methods.send(t(chip))">{{ t(chip) }}</button>
                            </div>
                        </template>
                    </NuxtChatMessages>
                    <template #prompt>
                        <p v-if="!history.length" class="pb-2 text-xs text-dimmed">
                            {{ t('ai.legal.leading') }}
                            <NuxtLink target="_blank" :to="`/${locale}/legal/privacy`" class="link">{{ t('ai.legal.privacy') }}</NuxtLink>
                            {{ t('ai.legal.and') }}
                            <NuxtLink target="_blank" :to="`/${locale}/legal/processing`" class="link">{{ t('ai.legal.processing') }}</NuxtLink>
                        </p>
                        <form class="cut cut-row flex items-end gap-2 bg-panel p-2 pl-4.5" data-cut="tr" @submit.prevent="methods.submit">
                            <textarea
                                v-model="state.input"
                                rows="1"
                                maxlength="1000"
                                :placeholder="t('ai.placeholder')"
                                :aria-label="t('ai.placeholder')"
                                class="field-sizing max-h-32 min-w-0 grow resize-none py-2 outline-none placeholder:text-dimmed"
                                @keydown.enter.exact.prevent="methods.submit"
                            />
                            <NuxtButton v-if="status === 'streaming' || status === 'submitted'" class="corner-icon" @click="stop()">{{ t('ai.stop') }}</NuxtButton>
                            <NuxtButton v-else type="submit" class="corner-icon">{{ t('ai.send') }}</NuxtButton>
                        </form>
                    </template>
                </NuxtChatPalette>
            </div>
        </template>
    </NuxtSlideover>
</template>
