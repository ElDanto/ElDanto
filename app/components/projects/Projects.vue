<script setup lang="ts">
    import { useCmsStore } from '~/stores/cms'
    import { provideProjectsStore } from '~/stores/projects'

    const props = defineProps<{
        exclude?: string
    }>()

    const { t } = useI18n()
    const cmsStore = useCmsStore()

    const { data } = await cmsStore.projects()
    const items = computed<ProjectsQuery>(() => (data.value ?? []).filter(project => project.id !== props.exclude))
    const projectsStore = provideProjectsStore(items, props.exclude ?? 'all')
</script>

<template>
    <LayoutSection v-if="projectsStore.items.length" name="projects" :title="props.exclude ? t('sections.other_projects') : t('sections.projects')" path="/projects" cut="tl">
        <template v-if="projectsStore.tags.length" #detail>
            <ProjectsPrompt/>
            <ProjectsOutput/>
        </template>
        <ProjectsGrid :projects="projectsStore.sorted"/>
    </LayoutSection>
</template>
