<script setup lang="ts">
    import { ASSISTANT_FORMATS, useAssistantStore } from '~/stores/assistant'

    type CvFile = typeof ASSISTANT_FORMATS[number] & { to: string }

    const props = defineProps<{
        input?: unknown
        output?: unknown
        loading?: boolean
        status?: string
    }>()

    const { t, locale } = useI18n()
    const assistantStore = useAssistantStore()

    const state = ref<{ failed?: string, broken?: string }>({})

    async function download(file: CvFile): Promise<void> {
        if (assistantStore.downloads[file.to]) return
        assistantStore.downloads[file.to] = true
        state.value.failed = undefined
        const started = performance.now()
        try {
            const response = await fetch(file.to)
            if (!response.ok) throw new Error(response.statusText)
            const url = URL.createObjectURL(await response.blob())
            const link = document.createElement('a')
            link.href = url
            link.download = `cv.${file.format}`
            link.click()
            setTimeout(() => URL.revokeObjectURL(url), 60_000)
        } catch {
            state.value.failed = file.label
        } finally {
            // A cache hit can finish before the second click of a double-click.
            setTimeout(() => { delete assistantStore.downloads[file.to] }, Math.max(0, 600 - (performance.now() - started)))
        }
    }

    const result = computed<{ locale?: string } | undefined>(() => props.loading ? undefined : assistantStore.parse<{ locale?: string }>(props.output))
    const base = computed<string>(() => `/api/public/${result.value?.locale ?? locale.value}/cv`)
    const files = computed<CvFile[]>(() => ASSISTANT_FORMATS.map((file) => ({ ...file, to: `${base.value}.${file.format}` })))
</script>

<template>
    <AssistantShell :loading="props.loading" :status="props.status" path="/files">
        <div v-if="result" class="flex items-start gap-1.5">
            <a v-if="state.broken !== base" :href="`${base}.pdf`" target="_blank" :aria-label="t('ai.blocks.cv_open')" :title="t('ai.blocks.cv_open')" class="cut cut-small aspect-a4 w-28 shrink-0 overflow-hidden bg-chip transition hover:brightness-95" data-cut="bl">
                <img :key="base" :src="`${base}.png`" alt="" class="size-full object-cover object-top" @error="state.broken = base">
            </a>
            <ul class="cut cut-row flex min-w-0 grow flex-col gap-1 bg-panel px-4.5 py-3" data-cut="br">
                <li v-for="file in files" :key="file.format" class="flex flex-wrap items-center justify-between gap-x-3">
                    <button type="button" class="link flex items-center gap-1.5 disabled:text-dimmed" :disabled="assistantStore.downloads[file.to]" :aria-busy="assistantStore.downloads[file.to]" :aria-label="t('ai.blocks.cv_download', { format: file.label })" @click="download(file)">
                        cv.{{ file.format }}<NuxtIcon v-if="assistantStore.downloads[file.to]" name="mingcute:loading-3-line" class="size-4 animate-spin"/>
                    </button>
                    <span class="text-dimmed">{{ t(`ai.blocks.format_${file.format}`) }}</span>
                </li>
                <li v-if="state.failed" role="alert" class="text-number">{{ t('ai.blocks.cv_error', { format: state.failed }) }}</li>
            </ul>
        </div>
    </AssistantShell>
</template>
