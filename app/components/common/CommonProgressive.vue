<script setup lang="ts">
    import { galleryLayers } from '#shared/utils/images'

    const props = defineProps<{
        src: string
        video?: string
        alt: string
        loading?: 'lazy' | 'eager'
        cover?: boolean
    }>()

    const image = useImage()

    const layers = useTemplateRef<HTMLImageElement[]>('layers')

    const state = ref<{ loaded: number[], visible: number }>({ loaded: [0], visible: 0 })

    function loaded(step: number): void {
        if (step > state.value.visible && !state.value.loaded.includes(step)) state.value.loaded.push(step)
    }

    const sources = computed<string[]>(() => galleryLayers(props.src).map(layer => image(props.src, layer)))

    watch(() => props.src, () => { state.value = { loaded: [0], visible: 0 } })
    onMounted(() => {
        for (const layer of layers.value ?? []) {
            if (layer.complete && layer.naturalWidth) loaded(Number(layer.dataset.step))
        }
    })
</script>

<template>
    <CommonVideo v-if="props.video" :video="props.video" :poster="props.src" :alt="props.alt" :loading="props.loading" :cover="props.cover"/>
    <span v-else role="img" :aria-label="props.alt" class="grid size-full grid-cols-1 grid-rows-1">
        <img
            v-for="(src, step) in sources"
            :key="src"
            ref="layers"
            :data-step="step"
            :src="src"
            alt=""
            :loading="props.loading"
            draggable="false"
            class="col-start-1 row-start-1 size-full min-h-0 min-w-0"
            :class="[
                props.cover ? 'object-cover' : 'object-contain',
                (step < state.visible || !state.loaded.includes(step)) && 'invisible',
                step === 0 && 'pixelated',
                state.loaded.includes(step) && step === 1 && 'motion-safe:animate-preview',
                state.loaded.includes(step) && step === 2 && 'motion-safe:animate-detail',
            ]"
            @load="loaded(step)"
            @animationend.self="state.visible = Math.max(state.visible, step)"
        >
    </span>
</template>
