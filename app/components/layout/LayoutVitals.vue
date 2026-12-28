<script setup lang="ts">
    import { formatDuration, formatLayoutShift } from '~/lib/vitals'

    const { t, locale } = useI18n()
    const groups = [['TTFB', 'FCP'], ['LCP', 'INP', 'CLS']] as const
    const metrics = groups.flat()
    const state = useState<Partial<Record<typeof metrics[number], number | '—'>>>('web-vitals', () => ({}))

    function display(metric: typeof metrics[number]): string | undefined {
        const value = state.value[metric]
        if (typeof value !== 'number') return value
        return metric === 'CLS' ? formatLayoutShift(value, locale.value) : formatDuration(value, locale.value)
    }

    onMounted(() => callOnce('observe-web-vitals', async () => {
        const types = window.PerformanceObserver?.supportedEntryTypes ?? []
        if (!types.includes('navigation')) state.value.TTFB = '—'
        if (!types.includes('paint')) state.value.FCP = '—'
        if (!types.includes('largest-contentful-paint')) state.value.LCP = '—'
        if (!types.includes('layout-shift') || !types.includes('paint')) state.value.CLS = '—'
        if (!types.includes('event') || !window.PerformanceEventTiming || !('interactionId' in PerformanceEventTiming.prototype)) state.value.INP = '—'

        // A background load or a visit without input may never produce a sample.
        window.setTimeout(() => {
            for (const metric of metrics) state.value[metric] ??= '—'
        }, 5000)

        const { onTTFB, onFCP, onLCP, onINP, onCLS } = await import('web-vitals')
        const options = { reportAllChanges: true }
        onTTFB(({ value }) => { state.value.TTFB = value })
        onFCP(({ value }) => { state.value.FCP = value })
        onLCP(({ value }) => { state.value.LCP = value }, options)
        onINP(({ value }) => { state.value.INP = value }, { ...options, durationThreshold: 16 })
        onCLS(({ value }) => { state.value.CLS = value }, options)
    }))
</script>

<template>
    <div class="flex flex-col items-center gap-x-2 lg:items-end @lg:flex-row tabular-nums text-comment" :title="t('labels.vitals')">
        <template v-for="(group, row) in groups" :key="group[0]">
            <span v-if="row" aria-hidden="true" class="hidden @lg:inline">/</span>
            <div class="flex items-center gap-x-2 max-sm:gap-x-1">
                <template v-for="(metric, index) in group" :key="metric">
                    <span v-if="index" aria-hidden="true">/</span>
                    <span class="inline-flex items-center gap-ch">
                        {{ metric }}
                        <span v-if="state[metric] !== undefined">{{ display(metric) }}</span>
                        <span v-else role="status" :aria-label="t('labels.measuring')" class="size-3 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"/>
                    </span>
                </template>
            </div>
        </template>
    </div>
</template>
