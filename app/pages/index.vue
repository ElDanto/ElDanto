<script setup lang="ts">
    import { structured } from '~/lib/structured'
    import { useCmsStore } from '~/stores/cms'

    const { t, locale } = useI18n()
    const config = useRuntimeConfig().public
    const cmsStore = useCmsStore()

    const image = useImage()
    const [{ data }, { data: projects }] = await Promise.all([cmsStore.profile(), cmsStore.projects(), cmsStore.experience()])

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
                        description: data.value?.summary?.description,
                        image: data.value?.summary?.image ? new URL(image(data.value.summary.image, { width: 400, height: 400 }), config.site.url).href : undefined,
                        sameAs: Object.values(data.value?.links ?? {}).map(link => link?.to).filter(to => to?.startsWith('http')),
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

    if (data.value?.summary) {
        const info = cmsStore.fetch(data.value)
        defineOgImage('OgIndex.takumi', {
            site: config.site.url.replace(/^https?:\/\//, ''),
            photo: data.value.summary.image,
            name: info.user ?? config.schema.person.fullname,
            role: info.role,
            uptime: info.uptime,
            runtime: stack(data.value.skills).find(group => group.type === 'languages')?.items,
            company: info.deployed?.company,
        })
    }

    useSeoMeta({
        title: t('pages.index'),
        ogTitle: () => `${person(data.value?.summary)} — ${t('pages.index')}`,
        description: () => data.value?.summary?.description ?? '',
        ogDescription: () => data.value?.summary?.description ?? '',
    })
</script>

<template>
    <Profile/>
    <Skills/>
    <LazyExperience :hydrate-on-visible="{ rootMargin: '300px' }"/>
    <LazyProjects :hydrate-on-visible="{ rootMargin: '300px' }"/>
</template>
