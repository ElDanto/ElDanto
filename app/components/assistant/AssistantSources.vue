<script setup lang="ts">
    import { useAssistantStore, type AssistantSources } from '~/stores/assistant'

    const props = defineProps<{
        input?: unknown
        output?: unknown
        loading?: boolean
        status?: string
    }>()

    const assistantStore = useAssistantStore()

    const result = computed<AssistantSources | undefined>(() => props.loading ? undefined : assistantStore.parse<AssistantSources>(props.output))
</script>

<template>
    <AssistantShell :loading="props.loading" :status="props.status" path="/search">
        <div class="cut cut-row bg-panel px-4.5 py-3" data-cut="br">
            <ol v-if="result?.results?.length" class="flex flex-col gap-2">
                <li v-for="source in result.results.slice(0, 4)" :key="source.url" class="flex min-w-0 flex-col">
                    <a :href="source.url" target="_blank" rel="noopener nofollow" class="link truncate">{{ source.title }}</a>
                    <span class="text-dimmed">{{ assistantStore.domain(source.url) }}</span>
                </li>
            </ol>
        </div>
    </AssistantShell>
</template>
