<script setup lang="ts">
    const url = '/content/dashboard/documents'
    const state = ref<{ revision: number, loaded?: boolean }>({ revision: 0 })

    function reload() {
        state.value.loaded = undefined
        state.value.revision++
    }
</script>

<template>
    <div class="flex min-h-0 flex-1 flex-col gap-2.5 max-sm:gap-2">
        <header class="cut flex shrink-0 items-center gap-2.5 bg-panel p-2.5 pl-5.5 max-sm:pl-4" data-cut="tr">
            <h1 class="mr-auto text-lg">Content</h1>
            <a :href="url" target="_blank" rel="noopener" class="link">Open in new tab</a>
            <NuxtButton square color="neutral" variant="soft" icon="mingcute:refresh-2-line" aria-label="Reload editor" title="Reload editor" :loading="!state.loaded" @click="reload"/>
        </header>
        <iframe :key="state.revision" class="cut w-full flex-1 bg-panel" data-cut="bl" :src="url" title="Clarity CMS" @load="state.loaded = true"/>
    </div>
</template>
