<script setup lang="ts">
    const props = withDefaults(defineProps<{
        path: string
        method?: 'GET' | 'POST'
    }>(), { method: 'GET' })
</script>

<template>
    <span class="min-w-0 wrap-anywhere"><span class="corner mr-2 inline-block bg-accent px-3 py-0.5 font-bold text-white">{{ props.method }}</span>{{ props.path }}<slot/></span>
</template>
