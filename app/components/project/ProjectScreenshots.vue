<script setup lang="ts">
    import { useCmsStore } from '~/stores/cms'

    const props = defineProps<{
        id: string
    }>()
    const cmsStore = useCmsStore()

    const { data } = await cmsStore.screenshots(() => props.id)

    const state = ref<{ index: number }>({ index: 0 })

    const pad = (value: number): string => String(value).padStart(2, '0')

    const gallery = computed<string[]>(() => (data.value?.images ?? []).filter(Boolean))

    const current = computed<string | undefined>(() => gallery.value[state.value.index] ?? gallery.value[0])

    const animated = computed<boolean>(() => !!current.value?.endsWith('.gif'))

    watch(gallery, () => { state.value.index = 0 })
</script>

<template>
    <LayoutSection v-if="data && gallery.length" name="screenshots" :contact="false" :title="`\0d~/projects/${props.id} \0p$ \0ols \0sscreenshots/ \0c # ${pad(state.index)} / ${pad(gallery.length - 1)}`">
        <div :aria-label="data.name" class="bg-grid flex flex-col gap-3 p-8 max-sm:p-4">
            <GalleryPreview :id="props.id" v-model:index="state.index" :images="gallery" :label="data.name" class="relative">
                <div class="h-80 w-full border border-default bg-default sm:h-120 relative overflow-hidden">
                    <NuxtImg
                        loading="lazy"
                        sizes="480px sm:640px md:768px lg:1024px"
                        format="webp"
                        quality="80"
                        :src="current"
                        alt=""
                        class="object-cover h-full w-full absolute blur-3xl scale-150 grayscale"
                    />
                    <NuxtImg
                        loading="lazy"
                        :sizes="animated ? undefined : '480px sm:640px md:768px lg:1024px'"
                        :format="animated ? 'gif' : 'webp'"
                        :densities="animated ? '1x' : undefined"
                        :quality="animated ? undefined : 80"
                        :src="current"
                        :alt="`${data.name} · ${state.index + 1} / ${gallery.length}`"
                        class="object-contain h-full w-full absolute z-2"
                    />
                </div>
            </GalleryPreview>
            <GalleryThumbnails v-model="state.index" :images="gallery" :label="data.name" class="relative"/>
        </div>
    </LayoutSection>
</template>
