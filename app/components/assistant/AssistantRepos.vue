<script setup lang="ts">
    import { useAssistantStore, type AssistantList, type AssistantQuery, type AssistantRepo } from '~/stores/assistant'

    const props = defineProps<{
        input?: unknown
        output?: unknown
        loading?: boolean
        status?: string
    }>()

    const { t } = useI18n()
    const assistantStore = useAssistantStore()

    const query = computed<AssistantQuery | undefined>(() => props.loading ? undefined : assistantStore.parse<AssistantQuery>(props.output))
    const { data, pending } = useAsyncData<AssistantList<AssistantRepo> | undefined>(() => `assistant:repos:${JSON.stringify(query.value)}`, () => assistantStore.block<AssistantRepo>('repos', query.value), { server: false })
</script>

<template>
    <AssistantShell :loading="props.loading || pending" :status="props.status" path="/repos">
        <div class="cut cut-row bg-panel px-4.5 py-3" data-cut="br">
            <ul v-if="data?.items?.length" class="flex flex-col gap-3">
                <li v-for="item in data.items" :key="item.repo" class="flex min-w-0 flex-col">
                    <a :href="`https://github.com/${item.repo}`" target="_blank" class="link truncate">{{ item.repo }}</a>
                    <span>{{ item.github?.description ?? item.name }}</span>
                    <span class="flex flex-wrap gap-x-4 text-dimmed">
                        <span v-if="item.github?.language">{{ item.github.language }}</span>
                        <span v-if="item.github?.stars !== undefined">{{ t('ai.blocks.stars') }}: {{ item.github.stars }}</span>
                        <span v-if="item.github?.forks">{{ t('ai.blocks.forks') }}: {{ item.github.forks }}</span>
                    </span>
                </li>
            </ul>
        </div>
    </AssistantShell>
</template>
