<script setup lang="ts">
    const { t } = useI18n()
    const state = useState<{ lcp?: string, inp?: string, cls?: string }>('web-vitals', () => ({}))

    onMounted(() => callOnce('observe-web-vitals', async () => {
        const types = window.PerformanceObserver?.supportedEntryTypes ?? []
        if (!types.includes('largest-contentful-paint')) state.value.lcp = '—'
        if (!types.includes('layout-shift') || !types.includes('paint')) state.value.cls = '—'
        if (!types.includes('event') || !window.PerformanceEventTiming || !('interactionId' in PerformanceEventTiming.prototype)) state.value.inp = '—'

        const { onLCP, onINP, onCLS } = await import('web-vitals')
        const options = { reportAllChanges: true }
        onLCP(({ value }) => { state.value.lcp = `${(value / 1000).toFixed(2)} s` }, options)
        onINP(({ value }) => { state.value.inp = `${Math.round(value)} ms` }, { ...options, durationThreshold: 16 })
        onCLS(({ value }) => { state.value.cls = value.toFixed(3) }, options)
    }))
</script>

<template>
    <div class="flex flex-wrap justify-center gap-x-2 max-sm:gap-x-1 tabular-nums text-comment" :title="t('labels.vitals')">
        <span>LCP {{ state.lcp ?? '…' }}</span>
        <span aria-hidden="true">/</span>
        <span>INP {{ state.inp ?? '…' }}</span>
        <span aria-hidden="true">/</span>
        <span>CLS {{ state.cls ?? '…' }}</span>
    </div>
</template>
