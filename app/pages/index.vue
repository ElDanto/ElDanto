<script setup lang="ts">
    import { structured } from '~/lib/structured'
    import { useCmsStore } from '~/stores/cms'

    const { t, locale } = useI18n()
    const theme = useColorMode()
    const config = useRuntimeConfig().public
    const cmsStore = useCmsStore()

    const image = useImage()
    const [{ data }, { data: projects }] = await Promise.all([cmsStore.profile(), cmsStore.projects()])

    useHead(() => ({
        script: [{
            type: 'application/ld+json',
            textContent: structured({
                '@graph': [{
                    '@type': 'ProfilePage',
                    url: `${config.site.url}/${locale.value}`,
                    mainEntity: {
                        '@type': 'Person',
                        name: config.schema.person.fullname,
                        jobTitle: config.schema.person.position,
                        description: data.value?.summary.description,
                        image: data.value?.summary.image ? new URL(image(data.value.summary.image, { width: 400, height: 400 }), config.site.url).href : undefined,
                        sameAs: Object.values(data.value?.links ?? {}).map(link => link?.to).filter(Boolean),
                        knowsAbout: data.value?.skills?.map(skill => skill.name),
                    },
                }, {
                    '@type': 'ItemList',
                    name: t('sections.projects'),
                    itemListElement: projects.value?.map((project, index) => ({
                        '@type': 'ListItem',
                        position: index + 1,
                        name: project.name,
                        url: `${config.site.url}/${locale.value}/projects/${project.id}`,
                    })),
                }],
            }),
        }],
    }))

    if (data.value) {
        const info = cmsStore.fetch(data.value)
        defineOgImage('OgIndex.takumi', {
            theme: theme.value as 'dark' | 'light',
            site: config.site.url.replace(/^https?:\/\//, ''),
            photo: data.value.summary.image,
            lines: [
                { key: t('profile.user'), value: info.user },
                { key: t('profile.role'), value: info.role },
                { key: t('profile.host'), value: info.host },
                { key: t('profile.uptime'), value: info.uptime },
                { key: t('profile.status'), value: data.value.summary.status },
            ].filter((row): row is { key: string, value: string } => !!row.value),
        })
    }

    useSeoMeta({
        title: t('pages.index'),
        ogTitle: () => `${data.value?.summary.title ?? ''} — ${t('pages.index')}`,
        description: () => data.value?.summary.description ?? '',
        ogDescription: () => data.value?.summary.description ?? '',
    })
</script>

<template>
    <Profile/>
    <LazyExperience hydrate-on-visible collapsible/>
    <LazyProjects :hydrate-on-visible="{ rootMargin: '300px' }"/>
</template>
