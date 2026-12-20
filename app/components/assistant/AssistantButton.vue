<script setup lang="ts">
    import { useAssistantStore } from '~/stores/assistant'

    const { t } = useI18n()
    const assistantStore = useAssistantStore()
</script>

<template>
    <div v-if="!assistantStore.open" data-cut="tl" class="fixed right-5 bottom-5 z-40 print:hidden">
        <NuxtButton class="corner-icon" @click="assistantStore.ask()">{{ t('ai.ask') }}</NuxtButton>
    </div>
</template>
