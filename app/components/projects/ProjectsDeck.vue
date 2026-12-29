<script setup lang="ts">
    const props = defineProps<{
        images: GalleryImage[]
        name: string
        id?: string
        bg?: string
    }>()

    const { t } = useI18n()

    const fan = [
        'z-30',
        'z-20 group-hover/deck:-translate-x-3 group-hover/deck:-rotate-6 group-focus-visible/deck:-translate-x-3 group-focus-visible/deck:-rotate-6',
        'z-10 group-hover/deck:-translate-x-6 group-hover/deck:-rotate-12 group-focus-visible/deck:-translate-x-6 group-focus-visible/deck:-rotate-12',
    ]

    const state = ref<{ open?: boolean, used?: boolean, index: number }>({ index: 0 })

    function open(): void {
        // used keeps the gallery mounted, otherwise closing has nothing to animate
        state.value = { open: true, used: true, index: 0 }
    }
</script>

<template>
    <div class="absolute top-5 right-5 z-20 transition-all duration-300 ease-out lg:translate-x-2 lg:opacity-0 lg:group-hover/tile:translate-x-0 lg:group-hover/tile:opacity-100 lg:has-focus-visible:translate-x-0 lg:has-focus-visible:opacity-100">
        <button
            type="button"
            :aria-label="`${t('labels.view_screenshots', { count: props.images.length })}: ${props.name}`"
            :title="t('labels.view_screenshots', { count: props.images.length })"
            class="group/deck relative block h-11 w-16"
            @click.stop="open"
            @keydown.enter.stop
        >
            <span
                v-for="({ src }, index) in props.images.slice(0, 3)"
                :key="src"
                class="absolute inset-0 origin-bottom-right overflow-hidden bg-chip transition-transform duration-300 ease-out"
                :class="fan[index]"
                :style="{ background: props.bg }"
            >
                <NuxtImg :src="src" width="128" height="88" densities="1x" fit="cover" format="webp" quality="55" loading="lazy" decoding="async" fetchpriority="low" alt="" class="size-full object-cover"/>
            </span>
        </button>
        <LazyGallery v-if="state.used" :id="props.id" v-model:open="state.open" v-model:index="state.index" :images="props.images" :label="props.name"/>
    </div>
</template>
