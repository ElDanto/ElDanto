<script setup lang="ts">
    import { useAdminStore } from '~/stores/admin'

    const props = defineProps<{ title: string, subtitle: string, pending: boolean, failed?: number, count?: number, empty?: string, board?: boolean }>()
    const emit = defineEmits<{ refresh: [] }>()
    const admin = useAdminStore()

    let timer: ReturnType<typeof setTimeout> | undefined
    const state = ref<{ refreshing?: boolean, refreshed?: boolean }>({})

    function refresh() {
        clearTimeout(timer)
        state.value = { refreshing: true }
        emit('refresh')
    }

    watch(() => props.pending, pending => {
        if (pending || !state.value.refreshing) return
        state.value = props.failed ? {} : { refreshed: true }
        timer = setTimeout(() => { state.value.refreshed = undefined }, 1500)
    })
    onBeforeUnmount(() => clearTimeout(timer))
    watch(() => props.failed, status => {
        if (status === 401 || status === 403) void admin.check()
    }, { immediate: true })
</script>

<template>
    <div class="mx-auto w-full px-4 pb-8 md:px-6" :class="board ? 'flex min-h-0 flex-1 flex-col 2xl:px-10' : 'max-w-screen-2xl xl:px-10'">
        <header class="flex flex-col gap-5 py-5 sm:py-6 xl:flex-row xl:items-center xl:justify-between xl:py-8">
            <div class="flex flex-col gap-1.5">
                <div class="flex items-center gap-3">
                    <h1 class="text-2xl! sm:text-3xl!">{{ title }}</h1>
                    <span v-if="count !== undefined" class="border border-primary/30 bg-primary/10 px-2 py-0.5 text-sm font-semibold text-primary tabular-nums">{{ count }}</span>
                </div>
                <p class="text-muted max-md:text-xs">{{ subtitle }}</p>
            </div>
            <div class="flex items-center gap-2 xl:flex-1 xl:justify-end">
                <slot name="toolbar"/>
                <button type="button" :disabled="pending" class="flex size-10 shrink-0 items-center justify-center border" :class="state.refreshed ? 'border-primary bg-primary/10 text-primary' : 'border-default'" aria-label="Refresh" title="Refresh" @click="refresh">
                    <NuxtIcon :name="state.refreshed ? 'mingcute:check-line' : 'mingcute:refresh-2-line'" class="size-4.5" :class="pending && 'animate-spin'"/>
                    <span class="sr-only" role="status">{{ state.refreshed ? 'Refreshed' : undefined }}</span>
                </button>
            </div>
        </header>
        <div :class="board ? 'min-h-0 flex-1 overflow-auto' : 'border border-default'" :aria-busy="pending">
            <div v-if="failed" role="alert" class="flex flex-col items-center gap-3 py-12 text-center">
                <NuxtIcon name="mingcute:refresh-2-line" class="size-6 text-muted"/>
                <p>{{ board && failed === 403 ? 'Board access denied' : failed === 503 ? 'Request storage is unavailable' : 'Could not load data' }}</p>
                <NuxtButton variant="outline" @click="refresh">Try again</NuxtButton>
            </div>
            <div v-else-if="empty || (pending && !state.refreshing && !board)" role="status" class="flex flex-col items-center gap-3 py-12 text-muted">
                <NuxtIcon v-if="!pending" name="mingcute:search-line" class="size-6"/>
                <p>{{ pending ? 'Loading…' : empty }}</p>
                <slot v-if="!pending" name="reset"/>
            </div>
            <slot v-else/>
        </div>
        <slot name="footer"/>
    </div>
</template>
