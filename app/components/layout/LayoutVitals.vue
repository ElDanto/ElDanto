<script setup lang="ts">
    const { t } = useI18n()
    const state = useState<{ lcp?: number, inp?: number, cls?: number }>('web-vitals', () => ({}))

    onMounted(() => callOnce('observe-web-vitals', async () => {
        const { onLCP, onINP, onCLS } = await import('web-vitals')
        const options = { reportAllChanges: true }
        onLCP(({ value }) => { state.value.lcp = value }, options)
        onINP(({ value }) => { state.value.inp = value }, options)
        onCLS(({ value }) => { state.value.cls = value }, options)
    }))
</script>

<template>
    <div class="flex flex-wrap justify-center gap-x-2 max-sm:gap-x-1 tabular-nums text-comment" :title="t('labels.vitals')">
        <span>LCP {{ state.lcp === undefined ? '—' : `${(state.lcp / 1000).toFixed(2)} s` }}</span>
        <span aria-hidden="true">/</span>
        <span>INP {{ state.inp === undefined ? '—' : `${Math.round(state.inp)} ms` }}</span>
        <span aria-hidden="true">/</span>
        <span>CLS {{ state.cls === undefined ? '—' : state.cls.toFixed(3) }}</span>
    </div>
</template>
