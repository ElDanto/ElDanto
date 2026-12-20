<script setup lang="ts">
    const props = defineProps<{
        src: string
        alt: string
        loading?: 'lazy' | 'eager'
    }>()

    const image = useImage()

    const layers = useTemplateRef<HTMLImageElement[]>('layers')

    const state = ref<{ loaded: number[], visible: number }>({ loaded: [0], visible: 0 })

    function loaded(step: number): void {
        if (step > state.value.visible && !state.value.loaded.includes(step)) state.value.loaded.push(step)
    }

    const sources = computed<string[]>(() => [
        image(props.src, { width: 160, format: 'webp', quality: 55 }),
        image(props.src, { width: 640, format: 'webp', quality: 75 }),
        image(props.src, props.src.endsWith('.gif') ? { format: 'gif' } : { width: 1920, format: 'webp', quality: 75 }),
    ])

    watch(() => props.src, () => { state.value = { loaded: [0], visible: 0 } })
    onMounted(() => {
        for (const layer of layers.value ?? []) {
            if (layer.complete && layer.naturalWidth) loaded(Number(layer.dataset.step))
        }
    })
</script>

<template>
    <span role="img" :aria-label="props.alt" class="grid size-full grid-cols-1 grid-rows-1">
        <img
            v-for="(src, step) in sources"
            :key="src"
            ref="layers"
            :data-step="step"
            :src="src"
            alt=""
            :loading="props.loading"
            draggable="false"
            class="col-start-1 row-start-1 size-full min-h-0 min-w-0 object-contain"
            :class="[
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
