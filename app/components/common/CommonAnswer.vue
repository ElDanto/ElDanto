<script setup lang="ts">
    const props = withDefaults(defineProps<{
        path: string
        method?: 'GET' | 'POST'
        status?: string
        cut?: string
    }>(), { status: '200 OK' })
</script>

<template>
    <div class="grid min-w-0 grid-rows-answer gap-1.5">
        <div class="cut cut-row flex items-center justify-between gap-3 bg-panel p-2 pr-4.5" :data-cut="props.cut">
            <CommonMethod :path="props.path" :method="props.method"/>
            <b class="shrink-0" :class="props.status.startsWith('2') ? 'text-key' : 'text-number'">{{ props.status }}</b>
        </div>
        <slot/>
    </div>
</template>
