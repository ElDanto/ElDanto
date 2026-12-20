<script setup lang="ts">
    import { useAssistantStore, type AssistantList, type AssistantQuery } from '~/stores/assistant'

    const props = defineProps<{
        input?: unknown
        output?: unknown
        loading?: boolean
        status?: string
    }>()

    const assistantStore = useAssistantStore()

    const query = computed<AssistantQuery | undefined>(() => props.loading ? undefined : assistantStore.parse<AssistantQuery>(props.output))
    const { data, pending } = useAsyncData<AssistantList<Tile> | undefined>(() => `assistant:projects:${JSON.stringify(query.value)}`, () => assistantStore.block<Tile>('projects', query.value), { server: false })
</script>

<template>
    <AssistantShell :loading="props.loading || pending" :status="props.status" path="/projects">
        <ProjectsGrid v-if="data?.items?.length" :projects="data.items" compact target="_blank"/>
    </AssistantShell>
</template>
