<script setup lang="ts">
    import { plain } from '~/lib/markdown'
    import { useCmsStore } from '~/stores/cms'

    const route = useRoute()
    const config = useRuntimeConfig().public
    const cmsStore = useCmsStore()
    const id = computed<string>(() => route.params.id?.toString() ?? '')

    const { data } = await cmsStore.legal(id)

    if (!data.value) throw createError({ status: 404, message: `"${id.value}" Document not found` })

    defineOgImage('OgLegal.takumi', {
        site: config.site.url.replace(/^https?:\/\//, ''),
        title: data.value.title,
        description: plain(data.value.description),
        author: data.value.author,
    })

    useSeoMeta({
        title: () => data.value?.title,
        ogTitle: () => `${data.value?.author ?? ''} — ${data.value?.title}`,
        description: () => plain(data.value?.description),
        ogDescription: () => plain(data.value?.description),
    })
</script>

<template>
    <LayoutSection v-if="data" name="legal">
        <div class="cut bg-panel px-5.5 py-3.25 max-sm:px-4" data-cut="tr">
            <h1 class="text-xl/tight">{{ data.title }}</h1>
            <p v-if="data.description" class="mt-1 text-dimmed">{{ data.description }}</p>
        </div>
        <div class="cut bg-panel px-5.5 py-5 max-sm:px-4" data-cut="bl">
            <MDC :value="data.content ?? ''" class="md"/>
        </div>
    </LayoutSection>
</template>
