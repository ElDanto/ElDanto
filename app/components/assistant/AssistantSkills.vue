<script setup lang="ts">
    import { useAssistantStore, type AssistantList, type AssistantQuery, type AssistantSkills } from '~/stores/assistant'

    const props = defineProps<{
        input?: unknown
        output?: unknown
        loading?: boolean
        status?: string
    }>()

    const { t } = useI18n()
    const assistantStore = useAssistantStore()

    const query = computed<AssistantQuery | undefined>(() => props.loading ? undefined : assistantStore.parse<AssistantQuery>(props.output))
    const { data, pending } = useAsyncData<AssistantList<AssistantSkills> | undefined>(() => `assistant:skills:${JSON.stringify(query.value)}`, () => assistantStore.block<AssistantSkills>('skills', query.value), { server: false })
</script>

<template>
    <AssistantShell :loading="props.loading || pending" :status="props.status" path="/stack">
        <CommonJson v-if="data?.groups?.length" :data="stackFields(data.groups)" :label="t('labels.stack')" data-cut="br"/>
    </AssistantShell>
</template>
