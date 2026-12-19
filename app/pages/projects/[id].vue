<script setup lang="ts">
    import { plain } from '~/lib/markdown'
    import { structured } from '~/lib/structured'
    import { useCmsStore } from '~/stores/cms'

    const nuxtApp = useNuxtApp()
    const route = useRoute()
    const theme = useColorMode()
    const config = useRuntimeConfig().public
    const cmsStore = useCmsStore()
    const id = computed<string>(() => route.params.id?.toString() ?? '')

    const { data } = await cmsStore.project(id)

    if (!data.value) throw createError({ status: 404, message: `"${id.value}" Project not found` })

    defineOgImage('OgProject.takumi', {
        theme: theme.value as 'dark' | 'light',
        site: config.site.url.replace(/^https?:\/\//, ''),
        id: id.value,
        name: data.value.name,
        description: plain(data.value.description),
        thumbnail: data.value.thumbnail,
        repo: data.value.repo,
        tags: [...new Set(data.value.tags ?? [])],
    })

    useHead(() => ({
        script: [{
            type: 'application/ld+json',
            textContent: structured({
                '@type': data.value?.repo ? 'SoftwareSourceCode' : 'CreativeWork',
                name: data.value?.name,
                description: plain(data.value?.description),
                url: config.site.url + route.path,
                codeRepository: data.value?.repo ? `https://github.com/${data.value.repo}` : undefined,
            }),
        }],
    }))

    useSeoMeta({
        title: () => data.value?.name,
        ogTitle: () => `${data.value?.author ?? ''} — ${data.value?.name}`,
        description: () => plain(data.value?.description),
        ogDescription: () => plain(data.value?.description),
    })

    onMounted(() => {
        // Nuxt's default scroll runs a frame after the new grid becomes visible.
        if (!nuxtApp.isHydrating && !route.hash && !window.history.state?.scroll) {
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
        }
    })
</script>

<template>
    <ProjectReadme :id/>
    <ProjectAbout :id/>
    <ProjectScreenshots :id/>
    <LazyProjects :hydrate-on-visible="{ rootMargin: '300px' }" :exclude="id"/>
</template>
