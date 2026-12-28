<script setup lang="ts">
    import type { BoardItem, RequestStage } from '#shared/types/requests'
    import { transitions } from '#shared/types/requests'

    defineProps<{ item: BoardItem, busy?: boolean, disabled?: boolean, first: boolean, last: boolean }>()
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
    <article class="border border-default bg-default text-xs wrap-anywhere transition-colors hover:border-primary/60 focus-within:border-primary" :aria-busy="busy" :draggable="!disabled">
        <header class="flex cursor-grab items-center gap-2 p-3 active:cursor-grabbing">
            <AdminAvatar :seed="item.fields.email || item.fields.telegram || item.card.id" class="size-7"/>
            <div class="min-w-0 flex-1">
                <strong class="text-sm font-semibold">{{ item.fields.name || 'Unnamed contact' }}</strong>
                <div class="flex flex-wrap gap-x-2 text-muted tabular-nums">
                    <time v-if="item.updatedAt" :datetime="item.updatedAt">{{ new Date(item.updatedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }}</time>
                    <span v-if="item.updates">{{ item.updates }} {{ item.updates === 1 ? 'update' : 'updates' }}</span>
                </div>
            </div>
            <NuxtIcon v-if="busy" name="mingcute:refresh-2-line" class="size-4 animate-spin text-primary"/>
            <div v-else-if="!first || !last" class="flex shrink-0 text-muted">
                <button v-if="!first" type="button" class="grid size-8 place-items-center" :disabled="disabled" aria-label="Move up" @click="emit('reorder', -1)">
                    <NuxtIcon name="mingcute:up-line" class="size-4"/>
                </button>
                <button v-if="!last" type="button" class="grid size-8 place-items-center" :disabled="disabled" aria-label="Move down" @click="emit('reorder', 1)">
                    <NuxtIcon name="mingcute:down-line" class="size-4"/>
                </button>
            </div>
        </header>
        <div v-if="item.fields.message" class="px-3 pb-2 leading-5">
            <p :class="!state.expanded && item.fields.message.length > 140 && 'line-clamp-4'" class="whitespace-pre-wrap">{{ item.fields.message }}</p>
            <button v-if="item.fields.message.length > 140" type="button" class="min-h-7 text-primary" :aria-expanded="!!state.expanded" @click="state.expanded = state.expanded ? undefined : true">{{ state.expanded ? 'Show less' : 'Read more' }}</button>
        </div>
        <div class="flex flex-col items-start px-3 pb-2">
            <template v-for="contact in contacts" :key="contact.key">
                <AdminCopy v-if="item.fields[contact.key]" :value="item.fields[contact.key]!" :label="`Copy ${contact.label}`" class="max-w-full">
                    <NuxtIcon :name="contact.icon" class="size-4 shrink-0 text-primary"/>
                    <span class="text-left">{{ item.fields[contact.key] }}</span>
                </AdminCopy>
            </template>
        </div>
        <footer v-if="transitions[item.card.stage].length" class="flex divide-x divide-default border-t border-default">
            <button v-for="target in transitions[item.card.stage]" :key="target" type="button" class="flex min-h-10 flex-1 items-center justify-center gap-2 disabled:opacity-60" :class="target === 'rejected' ? 'text-error' : target === 'accepted' ? 'text-success' : 'text-primary'" :disabled="disabled" @click="emit('move', target)">
                <NuxtIcon :name="actions[target].icon" class="size-4"/>
                {{ actions[target].label }}
            </button>
        </footer>
    </article>
</template>
