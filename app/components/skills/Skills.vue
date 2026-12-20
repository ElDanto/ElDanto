<script setup lang="ts">
    import { useCmsStore } from '~/stores/cms'
    import { useSkillsStore } from '~/stores/skills'

    const { t } = useI18n()
    const cmsStore = useCmsStore()
    const skillsStore = useSkillsStore()

    const { data } = await cmsStore.profile()

    const groups = computed<ReturnType<typeof stack>>(() => stack(data.value?.skills))
</script>

<template>
    <CommonRow
        v-if="groups.length"
        v-model:open="skillsStore.open"
        name="skills"
        heading="h2"
        :title="t('labels.stack')"
        :detail="plural(stackSize(groups), t('technologies.one'), t('technologies.two'), t('technologies.more'))"
        expandable
        cut="bl"
    >
        <CommonJson :data="stackFields(groups)" :label="t('labels.stack')" data-cut="br"/>
    </CommonRow>
</template>
