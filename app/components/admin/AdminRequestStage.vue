<script setup lang="ts">
    import type { RequestCard, RequestStage } from '#shared/types/requests'

    const props = defineProps<{ card: RequestCard }>()
    const emit = defineEmits<{ refresh: [] }>()
    const toast = useToast()
    const labels = { queue: 'Queue', processing: 'Processing', accepted: 'Accepted', rejected: 'Rejected' }
    const actions = {
        processing: { label: 'Start processing', icon: 'mingcute:arrow-right-line' },
        accepted: { label: 'Accept', icon: 'mingcute:check-line' },
        rejected: { label: 'Reject', icon: 'mingcute:close-line' },
    }
    type Target = keyof typeof actions
    const transitions: Record<RequestStage, Target[]> = {
        queue: ['processing'], processing: ['accepted', 'rejected'], accepted: [], rejected: [],
    }
    const state = ref<{ moving?: Target }>({})

    async function move(stage: Target) {
        if (state.value.moving) return
        state.value.moving = stage
        try {
            await $fetch('/api/admin/requests', {
                method: 'PATCH', body: { ...props.card, stage }, retry: 0,
            })
            emit('refresh')
        } catch (error) {
            const conflict = (error as { statusCode?: number }).statusCode === 409
            toast.add({ title: conflict ? 'Request changed. Review its latest stage.' : 'Could not move request', color: 'error' })
            emit('refresh')
        } finally {
            state.value.moving = undefined
        }
    }
</script>

<template>
    <div class="flex flex-wrap items-center gap-2 pt-1 text-xs">
        <span class="inline-flex items-center gap-2 max-sm:basis-full sm:mr-2" :class="{ 'text-muted': card.stage === 'queue', 'text-primary': card.stage === 'processing', 'text-success': card.stage === 'accepted', 'text-error': card.stage === 'rejected' }">
            <span class="size-1.5 bg-current"/>
            {{ labels[card.stage] }}
        </span>
        <button v-for="target in transitions[card.stage]" :key="target" type="button" class="inline-flex min-h-9 items-center gap-2 border border-default px-3 disabled:opacity-60" :disabled="!!state.moving" @click="move(target)">
            <NuxtIcon :name="state.moving === target ? 'mingcute:refresh-2-line' : actions[target].icon" :class="state.moving === target && 'animate-spin'" class="size-4"/>
            {{ actions[target].label }}
        </button>
    </div>
</template>
