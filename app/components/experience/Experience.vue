<script setup lang="ts">
    import { useCmsStore } from '~/stores/cms'

    const { t } = useI18n()
    const cmsStore = useCmsStore()

    const { data } = await cmsStore.experience()
</script>

<template>
    <LayoutSection v-if="data?.length" name="experience" :title="t('nav.experience')" path="/experience" cut="br">
        <div class="grid grid-cols-1 gap-1.5">
            <ExperienceItem v-for="(company, index) in data" :key="company.name" :company :index/>
        </div>
    </LayoutSection>
</template>
