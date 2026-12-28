<script setup lang="ts">
    import { refDebounced, useIntervalFn } from '@vueuse/core'
    import type { BoardCard, BoardItem, RequestStage } from '#shared/types/requests'
    import type { Position } from '@crumbleerp/flow'
    import { stages, transitions } from '#shared/types/requests'

    const toast = useToast()
    const labels = { queue: 'Queue', processing: 'Processing', accepted: 'Accepted', rejected: 'Rejected' }
    const colors = { queue: 'text-muted', processing: 'text-primary', accepted: 'text-success', rejected: 'text-error' }
    const state = ref<{
        query?: string
        moving?: string
        drag?: BoardCard
        target?: { stage: RequestStage, anchor?: string, after?: boolean }
    }>({})
    const search = refDebounced(computed<string | undefined>(() => {
        const value = state.value.query?.trim()
        return value?.length ? value : undefined
    }), 300)
    const { data, pending, error, refresh } = await useFetch('/api/admin/requests', {
        query: { search }, retry: 0, cache: 'no-store',
    })

    const methods = {
        async move(card: BoardCard, stage: RequestStage, position?: Position) {
            if (state.value.moving) return
            state.value.moving = card.id
            try {
                await $fetch('/api/admin/requests', {
                    method: 'PATCH', body: { id: card.id, version: card.version, stage, position }, retry: 0,
                })
                toast.add({ title: card.stage === stage ? 'Order saved' : `Moved to ${labels[stage]}`, duration: 1600 })
            } catch (err) {
                const status = (err as { statusCode?: number }).statusCode
                const title = status === 409 ? 'Request changed. Check the latest order.' : status === 403 ? 'Move not permitted' : 'Could not move request'
                toast.add({ title, color: 'error' })
            } finally {
                await refresh()
                state.value.moving = undefined
            }
        },
        reorder(items: BoardItem[], index: number, delta: number) {
            const anchor = items[index + delta]?.card.placement
            const card = items[index]?.card
            if (anchor && card) void methods.move(card, card.stage, delta > 0 ? { after: anchor } : { before: anchor })
        },
        allowed(stage: RequestStage) {
            const from = state.value.drag?.stage
            return !from || from === stage || transitions[from].includes(stage)
        },
        drag: {
            start(event: DragEvent, card: BoardCard) {
                if (!event.dataTransfer || state.value.moving) return
                event.dataTransfer.effectAllowed = 'move'
                event.dataTransfer.setData('text/plain', card.id)
                state.value.drag = card
            },
            over(event: DragEvent, stage: RequestStage) {
                const card = state.value.drag
                if (!card || !methods.allowed(stage)) return
                const element = (event.target as HTMLElement).closest<HTMLElement>('[data-placement]')
                const anchor = element?.dataset.placement
                if (anchor === card.placement) {
                    state.value.target = undefined
                    return
                }
                event.preventDefault()
                const rect = element?.getBoundingClientRect()
                const after = rect && event.clientY > rect.top + rect.height / 2
                state.value.target = { stage, anchor, after: after ? true : undefined }
            },
            end() {
                state.value.drag = undefined
                state.value.target = undefined
            },
            drop(stage: RequestStage) {
                const { drag, target } = state.value
                methods.drag.end()
                if (!drag || target?.stage !== stage) return
                const anchor = target.anchor
                void methods.move(drag, stage, !anchor ? { edge: 'last' } : target.after ? { after: anchor } : { before: anchor })
            },
        },
    }
    const columns = computed<{ stage: RequestStage, items: BoardItem[] }[]>(() => stages.map(stage => ({
        stage, items: data.value?.items.filter(item => item.card.stage === stage) ?? [],
    })))

    useIntervalFn(() => {
        if (!document.hidden && !state.value.drag && !state.value.moving && !pending.value) void refresh()
    }, 30000)
</script>

<template>
    <AdminList board title="Requests" subtitle="Contact requests from the assistant" :count="data?.total" :pending="pending" :failed="error?.statusCode" :empty="!data && pending ? 'Loading…' : undefined" @refresh="refresh()">
        <template #toolbar>
            <AdminSearch v-model="state.query" placeholder="Search requests"/>
        </template>
        <div class="flex h-full snap-x snap-mandatory gap-2 2xl:gap-3 overflow-x-auto">
            <section v-for="{ stage, items } in columns" :key="stage" :aria-label="labels[stage]" class="flex min-w-60 flex-1 snap-start flex-col border bg-elevated transition-colors max-sm:min-w-11/12" :class="[state.target?.stage === stage ? 'border-primary bg-primary/5' : 'border-default', !methods.allowed(stage) && 'opacity-40']" @dragover="methods.drag.over($event, stage)" @drop.prevent="methods.drag.drop(stage)">
                <header class="flex min-h-12 items-center gap-2.5 border-b border-default px-3">
                    <span class="size-2 bg-current" :class="colors[stage]"/>
                    <h2 class="text-sm! font-semibold">{{ labels[stage] }}</h2>
                    <span class="ml-auto text-xs text-muted tabular-nums">{{ items.length }}</span>
                </header>
                <div class="min-h-0 flex-1 space-y-2 overflow-y-auto p-2">
                    <AdminRequest v-for="(item, index) in items" :key="item.card.id" :item="item" :first="!index" :last="index === items.length - 1" :data-placement="item.card.placement" :busy="state.moving === item.card.id" :disabled="!!state.moving" :class="[state.drag?.id === item.card.id && 'opacity-40', state.target?.anchor === item.card.placement && (state.target.after ? 'border-b-2 border-b-primary' : 'border-t-2 border-t-primary')]" @move="methods.move(item.card, $event)" @reorder="methods.reorder(items, index, $event)" @dragstart="methods.drag.start($event, item.card)" @dragend="methods.drag.end"/>
                    <p v-if="!items.length" class="border border-dashed border-default px-2 py-6 text-center text-xs text-muted">{{ state.drag && methods.allowed(stage) ? 'Drop here' : search ? 'No matches' : 'No requests' }}</p>
                </div>
            </section>
        </div>
    </AdminList>
</template>
