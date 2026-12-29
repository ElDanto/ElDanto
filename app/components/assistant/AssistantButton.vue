<script setup lang="ts">
    import { useIntersectionObserver } from '@vueuse/core'
    import { useAssistantStore } from '~/stores/assistant'

    const { t } = useI18n()
    const assistantStore = useAssistantStore()

    const state = ref<{ footer?: boolean }>({})

    // the footer has its own button to the chat, and this one would cover its last line
    onMounted(() => useIntersectionObserver(document.getElementById('contacts'), ([entry]) => {
        state.value.footer = entry?.isIntersecting ? true : undefined
    }, { rootMargin: '0px 0px -80px 0px' }))
</script>

<template>
    <Transition
        enter-active-class="transition duration-300 ease-out"
        leave-active-class="transition duration-150 ease-out"
        enter-from-class="translate-y-2 opacity-0"
        leave-to-class="translate-y-2 opacity-0"
    >
        <div v-if="!assistantStore.open && !state.footer" data-cut="tl" class="fixed right-5 bottom-5 z-40 print:hidden">
            <NuxtButton class="corner-icon" @pointerenter="assistantStore.prepare" @focus="assistantStore.prepare" @click="assistantStore.ask()">{{ t('ai.ask') }}</NuxtButton>
        </div>
    </Transition>
</template>
