<script setup lang="ts">
    import type { JsonObject } from '~/lib/json'
    import { plain } from '~/lib/markdown'
    import { useAssistantStore } from '~/stores/assistant'
    import { useCmsStore } from '~/stores/cms'

    const config = useRuntimeConfig().public
    const { t } = useI18n()
    const assistantStore = useAssistantStore()
    const cmsStore = useCmsStore()

    const { data } = await cmsStore.footer()

    const legal = computed<JsonObject>(() => {
        const notes = cmsStore.notes(data.value?.legal).map(plain)
        return {
            contacts: data.value?.links.length ? data.value.links.map((link) => ({ $link: link.id, to: link.to })) : undefined,
            entity: config.schema.organization.legalName,
            inn: config.schema.organization.inn,
            ogrnip: config.schema.organization.ogrn,
            trademarks: notes.length ? notes : undefined,
            copyright: `© ${new Date().getFullYear()} ${config.site.author}`,
        }
    })
</script>

<template>
    <footer id="contacts" class="grid gap-2.5 max-sm:gap-2">
        <div class="cut flex items-center justify-between gap-3 bg-panel p-3.5 pl-5.5 max-sm:flex-col max-sm:items-stretch max-sm:p-3" data-cut="tr">
            <h2 class="text-lg max-sm:pl-1">{{ t('labels.contacts') }}</h2>
            <div class="flex gap-3.5 max-sm:flex-col max-sm:*:justify-center">
                <CommonContact v-if="assistantStore.requests" :label="t('labels.leave_message')"/>
                <CommonContact direct :label="t('labels.telegram')"/>
            </div>
        </div>
        <CommonJson :data="legal" :label="t('labels.contacts')" data-cut="bl"/>
        <LayoutVitals/>
    </footer>
</template>
