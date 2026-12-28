<script setup lang="ts">
    const url = '/content/dashboard/documents'
    const state = ref<{ revision: number, loaded?: boolean }>({ revision: 0 })

    function reload() {
        state.value.loaded = undefined
        state.value.revision++
    }
</script>

<template>
    <div class="flex min-h-0 flex-1 flex-col">
        <header class="flex h-14 shrink-0 items-center gap-3 border-b border-default px-4 md:px-6">
            <NuxtIcon name="mingcute:folder-open-line" class="size-5 text-primary"/>
            <h1 class="text-base!">Clarity CMS</h1>
            <NuxtButton class="ml-auto" variant="ghost" color="neutral" icon="mingcute:refresh-2-line" aria-label="Reload editor" :loading="!state.loaded" @click="reload"/>
            <a :href="url" target="_blank" rel="noopener" class="terminal-link flex items-center gap-2" aria-label="Open in a new tab">
                <span class="max-sm:hidden">Open in new tab</span><NuxtIcon name="mingcute:arrow-right-up-line" class="size-4"/>
            </a>
        </header>
        <iframe :key="state.revision" class="w-full flex-1 border-0" :src="url" title="Clarity CMS" @load="state.loaded = true"/>
    </div>
</template>
