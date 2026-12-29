<script setup lang="ts">
    import { useIntersectionObserver } from '@vueuse/core'

    const props = defineProps<{
        video: string
        poster: string
        alt: string
        priority?: boolean
        loading?: 'lazy' | 'eager'
        cover?: boolean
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
    <span class="grid size-full grid-cols-1 grid-rows-1">
        <NuxtImg
            :src="props.poster"
            v-bind="videoPoster.props"
            :fetchpriority="props.priority ? 'high' : undefined"
            :loading="props.loading"
            alt=""
            class="col-start-1 row-start-1 size-full min-h-0 min-w-0"
            :class="[props.cover ? 'object-cover' : 'object-contain', state.playing && 'invisible']"
        />
        <video
            ref="player"
            :src="state.started ? props.video : undefined"
            :aria-label="props.alt"
            autoplay muted loop playsinline
            preload="none"
            disablepictureinpicture
            class="col-start-1 row-start-1 size-full min-h-0 min-w-0"
            :class="[props.cover ? 'object-cover' : 'object-contain', !state.playing && 'opacity-0']"
            @playing="state.playing = true"
            @error="state.playing = undefined"
            @emptied="state.playing = undefined"
        />
    </span>
</template>
