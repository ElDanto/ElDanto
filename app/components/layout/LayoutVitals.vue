<script setup lang="ts">
    import type { JsonObject } from '~/lib/json'
    import { formatDuration, formatLayoutShift } from '~/lib/vitals'

    const { t, locale } = useI18n()
    const metrics = ['TTFB', 'FCP', 'LCP', 'INP', 'CLS'] as const
    const state = useState<Partial<Record<typeof metrics[number], number | '—'>>>('web-vitals', () => ({}))

    // a metric the browser could not measure is left out of the answer
    function display(metric: typeof metrics[number]): string | undefined {
        const value = state.value[metric]
        if (value === '—') return undefined
        if (value === undefined) return t('labels.measuring')
        return metric === 'CLS' ? formatLayoutShift(value, locale.value) : formatDuration(value, locale.value)
    }

    const answer = computed<JsonObject>(() => Object.fromEntries(metrics.map((metric) => [metric.toLowerCase(), display(metric)])))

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
    <CommonAnswer path="/vitals" cut="tr" class="print:hidden">
        <CommonJson :data="answer" :label="t('labels.vitals')" :title="t('labels.vitals')" data-cut="bl"/>
    </CommonAnswer>
</template>
