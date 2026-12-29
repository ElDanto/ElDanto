<script setup lang="ts">
    import { useClipboard } from '@vueuse/core'

    const props = defineProps<{ value: string, label: string, compact?: boolean }>()
    const { copy, copied } = useClipboard({ legacy: true })
    const toast = useToast()

    async function save() {
        try {
            await copy(props.value)
        } catch {
            toast.add({ title: 'Could not copy to clipboard', color: 'error' })
        }
    }
</script>

<template>
    <button type="button" class="relative -mx-1.5 inline-flex min-w-0 items-center gap-2 px-1.5 text-dimmed hover:text-key" :class="compact ? 'min-h-6' : 'min-h-8'" :aria-label="copied ? 'Copied' : props.label" :title="copied ? 'Copied' : props.value" @click="save">
        <slot/>
        <span v-if="copied" role="status" class="pointer-events-none absolute bottom-full left-0 z-10 bg-accent px-2 py-1 text-xs text-white">Copied</span>
        <NuxtIcon :name="copied ? 'mingcute:check-line' : 'mingcute:copy-2-line'" class="size-4 shrink-0" :class="copied && 'text-key'"/>
    </button>
</template>
