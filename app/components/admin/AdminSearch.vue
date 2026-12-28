<script setup lang="ts">
    defineProps<{ placeholder: string }>()
    const query = defineModel<string>({ set: value => value || undefined })
</script>

<template>
    <label class="flex h-10 min-w-0 flex-1 items-center gap-2.5 border border-default px-3 focus-within:border-primary xl:max-w-xs">
        <NuxtIcon name="mingcute:search-line" class="size-4.5 shrink-0 text-muted"/>
        <input v-model="query" :aria-label="placeholder" :placeholder="placeholder" maxlength="100" class="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-sm placeholder:text-muted sm:text-sm" @keydown.esc="query = undefined"/>
        <button v-if="query" class="flex items-center text-muted hover:text-primary" type="button" aria-label="Clear search" @click="query = undefined">
            <NuxtIcon name="mingcute:close-line" class="size-4"/>
        </button>
    </label>
</template>
