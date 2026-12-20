<script setup lang="ts">
    import { useAssistantStore, type AssistantList, type AssistantContact, type AssistantQuery } from '~/stores/assistant'

    const props = defineProps<{
        input?: unknown
        output?: unknown
        loading?: boolean
        status?: string
    }>()

    const assistantStore = useAssistantStore()

    const query = computed<AssistantQuery | undefined>(() => props.loading ? undefined : assistantStore.parse<AssistantQuery>(props.output))
    const { data, pending } = useAsyncData<AssistantList<AssistantContact> | undefined>(() => `assistant:contacts:${JSON.stringify(query.value)}`, () => assistantStore.block<AssistantContact>('contacts', query.value), { server: false })
</script>

<template>
    <AssistantShell :loading="props.loading || pending" :status="props.status" path="/contacts">
        <CommonJson v-if="data?.items?.length" :data="{ contacts: data.items.map((link) => ({ $link: assistantStore.host(link.to), to: link.to })) }" data-cut="br"/>
    </AssistantShell>
</template>
