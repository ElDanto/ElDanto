<script setup lang="ts">
    const { t } = useI18n()
    const metrics = ['LCP', 'INP', 'CLS'] as const
    const state = useState<Partial<Record<typeof metrics[number], string>>>('web-vitals', () => ({}))

    onMounted(() => callOnce('observe-web-vitals', async () => {
        const types = window.PerformanceObserver?.supportedEntryTypes ?? []
        if (!types.includes('largest-contentful-paint')) state.value.LCP = '—'
        if (!types.includes('layout-shift') || !types.includes('paint')) state.value.CLS = '—'
        if (!types.includes('event') || !window.PerformanceEventTiming || !('interactionId' in PerformanceEventTiming.prototype)) state.value.INP = '—'

        // A background load or a visit without input may never produce a sample.
        window.setTimeout(() => {
            for (const metric of metrics) state.value[metric] ??= '—'
        }, 5000)

        const { onLCP, onINP, onCLS } = await import('web-vitals')
        const options = { reportAllChanges: true }
        onLCP(({ value }) => { state.value.LCP = `${(value / 1000).toFixed(2)} s` }, options)
        onINP(({ value }) => { state.value.INP = `${Math.round(value)} ms` }, { ...options, durationThreshold: 16 })
        onCLS(({ value }) => { state.value.CLS = value.toFixed(3) }, options)
    }))
</script>

<template>
    <div class="flex flex-wrap justify-center gap-x-2 max-sm:gap-x-1 tabular-nums text-comment" :title="t('labels.vitals')">
        <template v-for="(metric, index) in metrics" :key="metric">
            <span v-if="index" aria-hidden="true">/</span>
            <span class="inline-flex items-center gap-ch">
                {{ metric }}
                <span class="inline-flex min-w-11 justify-center">
                    <span v-if="state[metric]">{{ state[metric] }}</span>
                    <span v-else role="status" :aria-label="t('labels.measuring')" class="size-3 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"/>
                </span>
            </span>
        </template>
    </div>
</template>
