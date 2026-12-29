<script setup lang="ts">
    import type { JsonObject } from '~/lib/json'
    import { host } from '~/lib/link'
    import { plain } from '~/lib/markdown'
    import { useCmsStore } from '~/stores/cms'

    const props = defineProps<{
        id: string
    }>()
    const { t } = useI18n()
    const cmsStore = useCmsStore()
    const images = useImage()
    const colorMode = useColorMode()
    const nuxtApp = useNuxtApp()

    const { data } = await cmsStore.readme(() => props.id)

    const cover = computed<{ format: string, sizes?: string, quality?: number, densities?: string }>(() => {
        const thumbnail = data.value?.thumbnail
        return [thumbnail?.dark, thumbnail?.light].some((src) => src?.endsWith('.gif')) ? { format: 'gif', densities: '1x' } : bannerImage.props
    })

    const thumbnail = data.value?.thumbnail
    const src = thumbnail?.[colorMode.value === 'light' ? 'light' : 'dark'] ?? thumbnail?.dark ?? thumbnail?.light
    if (src && (import.meta.server || !nuxtApp.isHydrating)) {
        const { sizes, densities, format, quality } = cover.value
        // IPX serializes modifiers in insertion order. Match NuxtImg's width-first URL.
        const candidate = images.getSizes(src, { sizes, densities, modifiers: { width: undefined, format, quality } })
        if (import.meta.client) {
            const banner = new Image()
            banner.fetchPriority = 'high'
            if (candidate.sizes) banner.sizes = candidate.sizes
            banner.srcset = candidate.srcset
            // The screen stands still during the page transition: a cached cover is worth the wait, a slow one is not.
            await Promise.race([banner.decode().catch(() => undefined), new Promise<void>((resolve) => setTimeout(resolve, 100))])
        } else if (!thumbnail?.dark || !thumbnail.light || thumbnail.dark === thumbnail.light) {
            // The theme is unknown on the server: preload only covers that do not depend on it.
            useHead({ link: [{ rel: 'preload', as: 'image', imagesrcset: candidate.srcset, imagesizes: candidate.sizes, fetchpriority: 'high' }] })
        }
    }

    const image = computed<boolean>(() => !!data.value?.thumbnail?.dark || !!data.value?.thumbnail?.light)
    const answer = computed<JsonObject>(() => {
        const project = data.value
        const tags = [...new Set(project?.tags ?? [])]
        const description = plain(project?.description).replace(/\s+/g, ' ').trim()
        return {
            description: description ? { $prose: description } : undefined,
            tags: tags.length ? tags : undefined,
            license: project?.license,
            repo: project?.repo ? { $link: project.repo, to: `https://github.com/${project.repo}` } : undefined,
            links: project?.links?.length ? project.links.map((link) => ({ $link: host(link), to: link })) : undefined,
            deps: project?.stack === 0 ? undefined : project?.stack,
        }
    })
</script>

<template>
    <section v-if="data" id="readme" class="grid grid-cols-1 gap-2.5 max-sm:gap-2">
        <div class="cut flex items-center justify-between gap-3 bg-panel p-3.5 pl-5.5 max-sm:flex-col max-sm:items-stretch max-sm:p-3" data-cut="tr">
            <h1 class="text-xl/tight max-sm:pl-1">{{ data.name }}</h1>
            <NuxtButton v-if="data.links?.[0]" :to="data.links[0]" external target="_blank" class="corner-main justify-center">{{ t('labels.open_site') }}</NuxtButton>
        </div>
        <div class="grid gap-2.5 max-sm:gap-2" :class="image && 'split:grid-cols-2'">
            <div v-if="image" class="cut relative overflow-hidden bg-inner max-split:aspect-video split:min-h-60" data-cut="bl">
                <CommonVideo v-if="data.thumbnailVideo && src" :video="data.thumbnailVideo" :poster="src" :alt="data.name" priority cover class="absolute inset-0"/>
                <CommonImage v-else :src="data.thumbnail!" :alt="data.name" v-bind="cover" fetchpriority="high" class="absolute inset-0 size-full object-cover"/>
            </div>
            <CommonAnswer :path="`/projects/${data.id}`" cut="br">
                <CommonJson :data="answer" :label="data.name" data-cut="tl"/>
            </CommonAnswer>
        </div>
    </section>
</template>
