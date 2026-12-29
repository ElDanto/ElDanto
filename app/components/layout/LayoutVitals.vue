<script setup lang="ts">
    import { formatDuration, formatLayoutShift } from '~/lib/vitals'

    const { t, locale } = useI18n()
    const metrics = ['TTFB', 'FCP', 'LCP', 'INP', 'CLS'] as const
    const state = useState<Partial<Record<typeof metrics[number], number | '—'>>>('web-vitals', () => ({}))

    // a metric the browser could not measure is left out
    function display(metric: typeof metrics[number]): string | undefined {
        const value = state.value[metric]
        if (value === '—') return undefined
        if (value === undefined) return '…'
        return metric === 'CLS' ? formatLayoutShift(value, locale.value) : formatDuration(value, locale.value)
    }

    const shown = computed<{ name: string, value: string }[]>(() => metrics.flatMap((metric) => {
        const value = display(metric)
        return value ? [{ name: metric.toLowerCase(), value }] : []
    }))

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
    <div class="cut cut-row flex items-center justify-between gap-x-6 gap-y-2 bg-panel p-2 pr-4.5 max-sm:flex-col max-sm:items-start print:hidden" data-cut="tr">
        <CommonMethod path="/vitals"/>
        <dl class="flex flex-wrap gap-x-5 gap-y-1 text-sm max-sm:gap-x-4 max-sm:px-1 max-sm:text-xs" :aria-label="t('labels.vitals')" :title="t('labels.vitals')">
            <div v-for="item in shown" :key="item.name" class="flex gap-1.5">
                <dt class="text-dimmed">{{ item.name }}</dt>
                <dd class="text-number">{{ item.value }}</dd>
            </div>
        </dl>
    </div>
</template>
