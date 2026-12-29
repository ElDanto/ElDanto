<script setup lang="ts">
    import { useAssistantStore } from '~/stores/assistant'
    import { useCmsStore } from '~/stores/cms'

    const props = defineProps<{
        label: string
        direct?: boolean
    }>()

    const { t } = useI18n()
    const assistantStore = useAssistantStore()
    const cmsStore = useCmsStore()

    const { data } = await cmsStore.footer()

    const to = computed<string | undefined>(() => (data.value?.links.find((link) => link.id === 'telegram') ?? data.value?.links.find((link) => link.id === 'email'))?.to)
</script>

<template>
    <NuxtButton v-if="assistantStore.requests && !props.direct" class="corner-main print:hidden" @pointerenter="assistantStore.prepare" @focus="assistantStore.prepare" @click="assistantStore.ask(t('ai.contact_intent'))">{{ props.label }}</NuxtButton>
    <NuxtButton v-else-if="to" :to external target="_blank" class="corner-main print:hidden">{{ props.label }}</NuxtButton>
</template>
