<script setup lang="ts">
    import type { JsonObject } from '~/lib/json'
    import { useAssistantStore, type AssistantList, type AssistantCompany, type AssistantQuery } from '~/stores/assistant'

    const props = defineProps<{
        input?: unknown
        output?: unknown
        loading?: boolean
        status?: string
    }>()

    const assistantStore = useAssistantStore()

    function answer(company: AssistantCompany): JsonObject {
        return {
            company: company.link ? { $link: company.name, to: company.link } : company.name,
            positions: company.positions.map((position) => ({
                position: position.name,
                period: `${assistantStore.date(position.from)} – ${assistantStore.date(position.to)}`,
                stack: position.skills?.length ? position.skills : undefined,
            })),
        }
    }

    const query = computed<AssistantQuery | undefined>(() => props.loading ? undefined : assistantStore.parse<AssistantQuery>(props.output))
    const { data, pending } = useAsyncData<AssistantList<AssistantCompany> | undefined>(() => `assistant:experience:${JSON.stringify(query.value)}`, () => assistantStore.block<AssistantCompany>('experience', query.value), { server: false })
</script>

<template>
    <AssistantShell :loading="props.loading || pending" :status="props.status" path="/experience">
        <div v-if="data?.items?.length" class="grid gap-1.5">
            <CommonJson v-for="(company, index) in data.items" :key="company.id" :data="answer(company)" class="cut-row" :data-cut="index % 2 ? 'bl' : 'br'"/>
        </div>
    </AssistantShell>
</template>
