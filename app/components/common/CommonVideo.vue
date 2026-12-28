<script setup lang="ts">
    import { useIntersectionObserver } from '@vueuse/core'

    const props = defineProps<{
        video: string
        poster: string
        alt: string
    }>()

    const player = useTemplateRef<HTMLVideoElement>('player')
    const state = ref<{ started?: boolean }>({})

    useIntersectionObserver(player, ([entry]) => {
        if (!entry?.isIntersecting) {
            player.value?.pause()
        } else if (!state.value.started) {
            state.value.started = true
        } else {
            player.value?.play().catch(() => undefined)
        }
    })
</script>

<template>
    <video
        ref="player"
        :src="state.started ? props.video : undefined"
        :poster="props.poster"
        :aria-label="props.alt"
        autoplay muted loop playsinline
        preload="none"
        disablepictureinpicture
    />
</template>
