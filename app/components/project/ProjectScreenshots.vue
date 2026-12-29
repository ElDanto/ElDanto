<script setup lang="ts">
    import { corner } from '~/lib/cuts'
    import { useCmsStore } from '~/stores/cms'

    const props = defineProps<{
        id: string
    }>()
    const { t } = useI18n()
    const cmsStore = useCmsStore()

    const { data } = await cmsStore.screenshots(() => props.id)

    const state = ref<{ index: number }>({ index: 0 })

    const gallery = computed<GalleryImage[]>(() => data.value?.images ?? [])

    watch(gallery, () => { state.value.index = 0 })
</script>

<template>
    <LayoutSection v-if="data && gallery.length" name="screenshots" :title="t('labels.screenshots')" cut="tr">
        <template #detail><span class="text-dimmed">{{ plural(gallery.length, t('images.one'), t('images.two'), t('images.more')) }}</span></template>
        <GalleryPreview :id="props.id" v-slot="{ open }" v-model:index="state.index" :images="gallery" :label="data.name">
            <div class="grid grid-cols-1 gap-2.5 max-sm:gap-2 sm:grid-cols-3">
                <button
                    v-for="({ src, video }, index) in gallery"
                    :key="video ?? src"
                    type="button"
                    class="cut group/shot aspect-video overflow-hidden bg-inner"
                    :data-cut="corner(index + 2)"
                    :aria-label="`${data.name}, ${index + 1} / ${gallery.length}`"
                    @click="open(index)"
                >
                    <CommonProgressive v-if="video || src.endsWith('.gif')" :src="src" :video="video" :alt="`${data.name}, ${index + 1} / ${gallery.length}`" loading="lazy" cover class="transition-transform duration-400 ease-out group-hover/shot:scale-104"/>
                    <NuxtImg v-else loading="lazy" v-bind="screenshotImage.props" :src="src" alt="" class="size-full object-cover transition-transform duration-400 ease-out group-hover/shot:scale-104"/>
                </button>
            </div>
        </GalleryPreview>
    </LayoutSection>
</template>
