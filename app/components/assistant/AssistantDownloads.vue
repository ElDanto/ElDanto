<script setup lang="ts">
    import { ASSISTANT_FORMATS, useAssistantStore } from '~/stores/assistant'

    const props = defineProps<{
        input?: unknown
        output?: unknown
        loading?: boolean
        status?: string
    }>()

    const { t, locale } = useI18n()
    const assistantStore = useAssistantStore()

    const result = computed<{ locale?: string } | undefined>(() => props.loading ? undefined : assistantStore.parse<{ locale?: string }>(props.output))
    const files = computed<{ format: string, label: string, to: string }[]>(() => ASSISTANT_FORMATS.map((file) => ({ ...file, to: `/api/public/${result.value?.locale ?? locale.value}/cv.${file.format}` })))
</script>

<template>
    <AssistantShell :loading="props.loading" :status="props.status" path="/files">
        <div class="cut cut-row bg-panel px-4.5 py-3" data-cut="br">
            <ul v-if="result" class="flex flex-col gap-1">
                <li v-for="file in files" :key="file.format" class="flex flex-wrap justify-between gap-x-3">
                    <a :href="file.to" download target="_blank" class="link">cv.{{ file.format }}</a>
                    <span class="text-dimmed">{{ t(`ai.blocks.format_${file.format}`) }}</span>
                </li>
            </ul>
        </div>
    </AssistantShell>
</template>
