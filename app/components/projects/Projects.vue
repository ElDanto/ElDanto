<script setup lang="ts">
    import { useCmsStore } from '~/stores/cms'
    import { provideProjectsStore } from '~/stores/projects'

    const props = defineProps<{
        exclude?: string
    }>()

    const cmsStore = useCmsStore()

    const { data } = await cmsStore.projects()
    const items = computed<ProjectsQuery>(() => (data.value ?? []).filter(project => project.id !== props.exclude))
    const projectsStore = provideProjectsStore(items)
    const { data: colors } = await cmsStore.colors(() => items.value.filter(project => !project.accent).map(project => project.logo))
</script>

<template>
    <LayoutSection v-if="projectsStore.items.length" name="projects" heading="~/projects">
        <template #title>
            <ProjectsPrompt v-if="projectsStore.tags.length" class="max-sm:hidden"/>
        </template>
        <template #detail>
            <ProjectsOutput v-if="projectsStore.tags.length" class="max-sm:hidden"/>
        </template>
        <ProjectsTags v-if="projectsStore.tags.length" class="sm:hidden"/>
        <ProjectsGrid :projects="projectsStore.sorted" :colors="colors ?? undefined"/>
    </LayoutSection>
</template>
