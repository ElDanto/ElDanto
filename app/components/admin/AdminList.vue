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

    const failure = computed<string>(() => {
        if (props.board && props.failed === 403) return 'Board access denied'
        if (props.board && props.failed === 503) return 'The request board is off. Requests are stored in the database and sent by email. deploy/flow/README.md tells how to turn it on.'
        return 'Could not load data'
    })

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
    <div class="flex flex-col gap-2.5 max-sm:gap-2" :class="props.board && 'min-h-0 flex-1'">
        <header class="cut flex shrink-0 flex-wrap items-center gap-2.5 bg-panel p-2.5 pl-5.5 max-sm:pl-4" data-cut="tr">
            <div class="mr-auto">
                <h1 class="text-lg">{{ props.title }} <span v-if="props.count !== undefined" class="text-number tabular-nums">{{ props.count }}</span></h1>
                <p class="text-xs text-dimmed max-sm:hidden">{{ props.subtitle }}</p>
            </div>
            <slot name="toolbar"/>
            <NuxtButton square color="neutral" variant="soft" :disabled="props.pending" aria-label="Refresh" title="Refresh" @click="refresh">
                <NuxtIcon :name="state.refreshed ? 'mingcute:check-line' : 'mingcute:refresh-2-line'" class="size-4.5" :class="props.pending && 'animate-spin'"/>
                <span class="sr-only" role="status">{{ state.refreshed ? 'Refreshed' : undefined }}</span>
            </NuxtButton>
        </header>
        <div :class="props.board ? 'min-h-0 flex-1 overflow-auto' : 'cut bg-panel'" data-cut="bl" :aria-busy="props.pending">
            <div v-if="props.failed" role="alert" class="cut flex flex-col items-center gap-3 bg-panel px-5.5 py-12 text-center" data-cut="bl">
                <p>{{ failure }}</p>
                <NuxtButton @click="refresh">Try again</NuxtButton>
            </div>
            <div v-else-if="props.empty || (props.pending && !state.refreshing && !props.board)" role="status" class="flex flex-col items-center gap-3 py-12 text-dimmed">
                <p>{{ props.pending ? 'Loading…' : props.empty }}</p>
                <slot v-if="!props.pending" name="reset"/>
            </div>
            <slot v-else/>
        </div>
        <slot name="footer"/>
    </div>
</template>
