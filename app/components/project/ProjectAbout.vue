<script setup lang="ts">
    import { useCmsStore } from '~/stores/cms'

    const props = defineProps<{
        id: string
    }>()
    const { t } = useI18n()
    const cmsStore = useCmsStore()

    const { data } = await cmsStore.about(() => props.id)

    const groups = computed<ReturnType<typeof stack>>(() => stack(data.value?.stack?.map((item) => ({ ...item, type: item.type || 'other' }))))
</script>

<template>
    <section v-if="data?.about || groups.length" id="about" :aria-label="t('labels.about')" class="grid grid-cols-1 gap-2.5 max-sm:gap-2">
        <CommonAnswer v-if="data?.about" :path="`/projects/${props.id}/readme`" cut="tr">
            <div class="cut flex min-w-0 flex-col gap-4 bg-panel px-5.5 py-4 max-sm:px-4" data-cut="bl">
                <MDC :value="data.about" class="md"/>
                <p v-if="data.copyright" class="text-dimmed">{{ data.copyright }}</p>
            </div>
        </CommonAnswer>
        <CommonAnswer v-if="groups.length" :path="`/projects/${props.id}/stack`" cut="br">
            <CommonJson :data="stackFields(groups)" :label="t('labels.stack')" data-cut="tl"/>
        </CommonAnswer>
    </section>
</template>
