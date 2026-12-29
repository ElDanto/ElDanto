<script setup lang="ts">
    const props = defineProps<{ placeholder: string }>()
    const query = defineModel<string>({ set: value => value || undefined })
</script>

<template>
    <NuxtInput v-model="query" variant="soft" icon="mingcute:search-line" :aria-label="props.placeholder" :placeholder="props.placeholder" maxlength="100" class="max-sm:order-last max-sm:w-full" @keydown.esc="query = undefined"/>
</template>
