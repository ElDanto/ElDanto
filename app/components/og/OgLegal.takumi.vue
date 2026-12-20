<script setup lang="ts">
    import { notch, palettes, pattern } from '~/lib/og'

    const props = defineProps<{
        site?: string
        title: string
        description?: string
        author?: string
    }>()

    const palette = palettes.dark
</script>

<template>
    <div class="flex size-full flex-col gap-3 p-7" :style="{ ...pattern(palette, 1.5), color: palette.text, fontFamily: 'CV Mono' }">
        <div class="flex items-center justify-between py-3 pr-7 pl-3" :style="{ backgroundImage: notch(palette.panel, 'tl', 20), fontSize: '26px' }">
            <div class="flex items-center">
                <span class="mr-3 px-4 py-1 font-bold" :style="{ backgroundImage: notch(palette.accent, 'tl', 11), color: '#ffffff' }">GET</span>
                <span>/legal</span>
            </div>
            <span class="font-bold" :style="{ color: palette.key }">200 OK</span>
        </div>
        <div class="flex flex-1 flex-col justify-center px-12 py-8" :style="{ backgroundImage: notch(palette.panel, 'br') }">
            <span class="font-bold" :style="{ fontSize: '52px', lineHeight: 1.15 }">{{ props.title }}</span>
            <span v-if="props.description" class="mt-6" :style="{ fontSize: '30px', lineHeight: 1.5, color: palette.dimmed }">{{ props.description }}</span>
            <span v-if="props.author" class="mt-6" :style="{ fontSize: '28px', color: palette.string }">{{ props.author }}</span>
        </div>
        <div class="flex px-9 py-4 font-bold" :style="{ backgroundImage: notch(palette.accent, 'bl', 20), color: '#ffffff', fontSize: '26px' }">{{ props.site }}</div>
    </div>
</template>
