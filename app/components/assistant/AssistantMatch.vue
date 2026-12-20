<script setup lang="ts">
    import { useAssistantStore, type AssistantMatch } from '~/stores/assistant'

    const props = defineProps<{
        input?: unknown
        output?: unknown
        loading?: boolean
        status?: string
    }>()

    const { t } = useI18n()
    const assistantStore = useAssistantStore()

    const colors = { match: 'text-key', partial: 'text-string', missing: 'text-number' }

    const result = computed<AssistantMatch | undefined>(() => props.loading ? undefined : assistantStore.parse<AssistantMatch>(props.output))

    function label(row: NonNullable<AssistantMatch['items']>[number]): string {
        if (row.status === 'partial') return t('ai.blocks.match_partial')
        if (row.status === 'missing') return t('ai.blocks.match_missing')
        return row.years ? t('ai.blocks.years', { n: row.years }) : t('ai.blocks.match_in_projects')
    }
</script>

<template>
    <AssistantShell :loading="props.loading" :status="props.status" path="/match">
        <div class="cut cut-row bg-panel px-4.5 py-3" data-cut="br">
            <div v-if="result?.items" class="flex flex-col gap-2">
                <p><b>{{ t('ai.blocks.match_score', { n: result.score }) }}</b></p>
                <ul class="flex flex-col gap-1">
                    <li v-for="(row, index) in result.items" :key="index" class="flex items-start justify-between gap-3">
                        <span class="min-w-0">{{ row.requirement }}</span>
                        <span class="shrink-0" :class="colors[row.status]">{{ label(row) }}</span>
                    </li>
                </ul>
                <p v-if="result.projects?.length" class="flex flex-wrap gap-x-3">
                    <span class="text-dimmed">{{ t('ai.blocks.match_projects') }}</span>
                    <button v-for="project in result.projects" :key="project.id" type="button" class="link" @click="assistantStore.project(project.id)">{{ project.name }}</button>
                </p>
            </div>
        </div>
    </AssistantShell>
</template>
