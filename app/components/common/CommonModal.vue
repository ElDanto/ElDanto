<script setup lang="ts">
    const props = defineProps<{
        title: string
        description: string
    }>()
    const emit = defineEmits<{ keydown: [event: KeyboardEvent] }>()
    const open = defineModel<boolean | undefined>('open')
    const { t } = useI18n()
</script>

<template>
    <NuxtModal v-model:open="open" fullscreen :transition="false" :title="props.title" :description="props.description" :ui="{ overlay: 'data-[state=closed]:animate-overlay-out data-[state=open]:animate-overlay-in', content: 'data-[state=closed]:animate-dialog-out data-[state=open]:animate-dialog-in' }">
        <template #content>
            <div class="flex h-full min-h-0 flex-col gap-2.5 bg-page bg-ornament p-5 max-sm:gap-2 max-sm:p-3" @keydown="emit('keydown', $event)">
                <header class="cut flex shrink-0 items-center gap-2.5 bg-panel p-2.5 pl-5.5 max-sm:pl-4" data-cut="tl">
                    <p class="mr-auto min-w-0 truncate"><b>{{ props.title }}</b> <span class="ml-1 text-dimmed tabular-nums">{{ props.description }}</span></p>
                    <slot name="actions"/>
                    <NuxtButton square color="neutral" variant="soft" icon="mingcute:close-line" :aria-label="t('labels.close')" @click="open = undefined"/>
                </header>
                <slot/>
                <slot name="footer"/>
            </div>
        </template>
    </NuxtModal>
</template>
