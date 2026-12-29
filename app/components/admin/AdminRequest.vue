<script setup lang="ts">
    import type { BoardItem, RequestStage } from '#shared/types/requests'
    import { transitions } from '#shared/types/requests'

    const props = defineProps<{ item: BoardItem, busy?: boolean, disabled?: boolean, first: boolean, last: boolean }>()
    const emit = defineEmits<{ move: [stage: RequestStage], reorder: [delta: number] }>()
    const contacts = [
        { key: 'email', label: 'email', icon: 'mingcute:mail-line' },
        { key: 'phone', label: 'phone number', icon: 'mingcute:phone-line' },
        { key: 'telegram', label: 'Telegram', icon: 'mingcute:send-plane-line' },
    ] as const
    const actions = {
        queue: { label: 'Queue', icon: 'mingcute:inbox-line' },
        processing: { label: 'Start processing', icon: 'mingcute:arrow-right-line' },
        accepted: { label: 'Accept', icon: 'mingcute:check-line' },
        rejected: { label: 'Reject', icon: 'mingcute:close-line' },
    }
    const state = ref<{ expanded?: boolean }>({})
</script>

<template>
    <article class="bg-panel text-xs wrap-anywhere" :aria-busy="props.busy" :draggable="!props.disabled">
        <header class="flex min-h-13 cursor-grab items-center gap-2 p-3 active:cursor-grabbing">
            <AdminAvatar :seed="props.item.fields.email || props.item.fields.telegram || props.item.card.id" class="size-7"/>
            <div class="min-w-0 flex-1">
                <strong class="text-sm font-semibold">{{ props.item.fields.name || 'Unnamed contact' }}</strong>
                <div class="flex flex-wrap gap-x-2 text-dimmed tabular-nums">
                    <time v-if="props.item.updatedAt" :datetime="props.item.updatedAt">{{ new Date(props.item.updatedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }}</time>
                    <span v-if="props.item.updates">{{ props.item.updates }} {{ props.item.updates === 1 ? 'update' : 'updates' }}</span>
                </div>
            </div>
            <NuxtIcon v-if="props.busy" name="mingcute:refresh-2-line" class="size-4 animate-spin text-key"/>
            <div v-else-if="!props.first || !props.last" class="flex shrink-0 text-dimmed">
                <button v-if="!props.first" type="button" class="grid size-8 place-items-center" :disabled="props.disabled" aria-label="Move up" @click="emit('reorder', -1)">
                    <NuxtIcon name="mingcute:up-line" class="size-4"/>
                </button>
                <button v-if="!props.last" type="button" class="grid size-8 place-items-center" :disabled="props.disabled" aria-label="Move down" @click="emit('reorder', 1)">
                    <NuxtIcon name="mingcute:down-line" class="size-4"/>
                </button>
            </div>
        </header>
        <div v-if="props.item.fields.message" class="px-3 pb-2 leading-5">
            <p :class="!state.expanded && props.item.fields.message.length > 140 && 'line-clamp-4'" class="whitespace-pre-wrap">{{ props.item.fields.message }}</p>
            <button v-if="props.item.fields.message.length > 140" type="button" class="min-h-7 text-key" :aria-expanded="!!state.expanded" @click="state.expanded = state.expanded ? undefined : true">{{ state.expanded ? 'Show less' : 'Read more' }}</button>
        </div>
        <div class="flex flex-col items-start px-3 pb-2">
            <template v-for="contact in contacts" :key="contact.key">
                <AdminCopy v-if="props.item.fields[contact.key]" :value="props.item.fields[contact.key]!" :label="`Copy ${contact.label}`" class="max-w-full">
                    <NuxtIcon :name="contact.icon" class="size-4 shrink-0 text-key"/>
                    <span class="text-left">{{ props.item.fields[contact.key] }}</span>
                </AdminCopy>
            </template>
        </div>
        <footer v-if="transitions[props.item.card.stage].length" class="flex gap-1.5 p-3 pt-0">
            <button v-for="target in transitions[props.item.card.stage]" :key="target" type="button" class="flex min-h-9 flex-1 items-center justify-center gap-1.5 bg-chip hover:bg-hover disabled:opacity-60" :class="target === 'rejected' ? 'text-number' : 'text-key'" :disabled="props.disabled" @click="emit('move', target)">
                <NuxtIcon :name="actions[target].icon" class="size-4"/>
                {{ actions[target].label }}
            </button>
        </footer>
    </article>
</template>
