<script setup lang="ts">
    import { useIntersectionObserver } from '@vueuse/core'

    const props = defineProps<{
        video: string
        poster: string
        alt: string
        priority?: boolean
        loading?: 'lazy' | 'eager'
    }>()

    const player = useTemplateRef<HTMLVideoElement>('player')
    const state = ref<{ started?: boolean, playing?: boolean }>({})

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
    <span class="block">
        <NuxtImg
            :src="props.poster"
            v-bind="videoPoster.props"
            :fetchpriority="props.priority ? 'high' : undefined"
            :loading="props.loading"
            alt=""
            class="size-full object-contain"
            :class="{ invisible: state.playing }"
        />
        <video
            ref="player"
            :src="state.started ? props.video : undefined"
            :aria-label="props.alt"
            autoplay muted loop playsinline
            preload="none"
            disablepictureinpicture
            class="absolute inset-0 size-full object-contain"
            :class="{ 'opacity-0': !state.playing }"
            @playing="state.playing = true"
            @error="state.playing = undefined"
            @emptied="state.playing = undefined"
        />
    </span>
</template>
