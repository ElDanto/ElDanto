<script setup lang="ts">
    import { useAssistantStore, type AssistantList, type AssistantProject, type AssistantQuery } from '~/stores/assistant'

    const props = defineProps<{
        input?: unknown
        output?: unknown
        loading?: boolean
        status?: string
    }>()

    const { t } = useI18n()
    const assistantStore = useAssistantStore()

    const query = computed<AssistantQuery | undefined>(() => props.loading ? undefined : assistantStore.parse<AssistantQuery>(props.output))
    const { data, pending } = useAsyncData<AssistantList<AssistantProject> | undefined>(() => `assistant:project:${JSON.stringify(query.value)}`, () => assistantStore.block<AssistantProject>('project', query.value), { server: false })

    const project = computed<AssistantProject | undefined>(() => data.value?.items?.[0])
</script>

<template>
    <AssistantShell :loading="props.loading || pending" :status="props.status" :path="`/projects/${project?.id ?? ''}`">
        <article v-if="project" class="cut cut-row flex flex-col gap-3 bg-panel px-4.5 py-3" data-cut="br">
            <header class="flex items-baseline justify-between gap-3">
                <h3 class="text-base">{{ project.name }}</h3>
                <span v-if="project.status" class="shrink-0 text-dimmed">{{ project.status }}</span>
            </header>
            <div v-if="project.images?.length" class="flex gap-2 overflow-x-auto">
                <NuxtImg v-for="src in project.images" :key="src" height="224" densities="1x" format="webp" loading="lazy" :src="src" alt="" class="h-28 w-auto shrink-0 object-cover"/>
            </div>
            <MDC v-if="project.description" :value="project.description" class="md"/>
            <p v-if="project.stack?.length" class="text-dimmed">{{ project.stack.join(', ') }}</p>
            <ul class="flex flex-col gap-1">
                <li v-if="project.repo"><a :href="`https://github.com/${project.repo}`" target="_blank" class="link">github.com/{{ project.repo }}</a></li>
                <li v-for="link in project.links ?? []" :key="link"><a :href="link" target="_blank" class="link">{{ assistantStore.host(link) }}</a></li>
            </ul>
            <NuxtButton class="w-fit" @click="assistantStore.project(project.id)">{{ t('ai.blocks.open') }}</NuxtButton>
        </article>
    </AssistantShell>
</template>
