<script setup lang="ts">
    import { lines } from '~/lib/json'
    import { notch, palettes, pattern, tint } from '~/lib/og'

    const props = defineProps<{
        site?: string
        photo?: string
        name: string
        role?: string
        uptime?: string
        runtime?: string[]
        company?: string
    }>()

    const palette = palettes.dark
</script>

<template>
    <div class="flex size-full gap-2.5 p-7" :style="{ ...pattern(palette, 1.5), color: palette.text, fontFamily: 'CV Mono' }">
        <img v-if="props.photo" :src="props.photo" width="400" height="544" class="object-cover" :style="{ width: '400px', height: '544px', clipPath: 'polygon(84px 0px, 400px 0px, 400px 544px, 0px 544px, 0px 84px)' }">
        <div class="flex min-w-0 flex-1 flex-col gap-3">
            <div class="flex flex-col px-9 py-4" :style="{ backgroundImage: notch(palette.panel, 'tr') }">
                <span v-for="word in props.name.split(' ')" :key="word" class="font-bold" :style="{ fontSize: '52px', lineHeight: '60px' }">{{ word }}</span>
            </div>
            <div class="flex items-center justify-between py-3 pr-7 pl-3" :style="{ backgroundImage: notch(palette.panel, 'bl', 20), fontSize: '24px' }">
                <div class="flex items-center">
                    <span class="mr-3 px-4 py-1 font-bold" :style="{ backgroundImage: notch(palette.accent, 'bl', 11), color: '#ffffff' }">GET</span>
                    <span>/health</span>
                </div>
                <span class="font-bold" :style="{ color: palette.key }">200 OK</span>
            </div>
            <div class="flex flex-1 flex-col justify-center py-3" :style="{ backgroundImage: notch(palette.panel, 'br'), fontSize: '22px', lineHeight: '33px' }">
                <div v-for="(line, index) in lines({ position: props.role, uptime: props.uptime, runtime: props.runtime, company: props.company })" :key="index" class="flex">
                    <span class="mr-6 justify-end" :style="{ width: '46px', display: 'flex', color: palette.dimmed }">{{ index + 1 }}</span>
                    <span :style="{ width: `${line.level * 26}px` }"/>
                    <span v-for="(part, item) in line.parts" :key="item" :style="{ color: tint(part, palette), whiteSpace: 'pre' }">{{ part.text }}</span>
                </div>
            </div>
            <div class="flex px-9 py-3 font-bold" :style="{ backgroundImage: notch(palette.accent, 'bl', 20), color: '#ffffff', fontSize: '26px' }">{{ props.site }}</div>
        </div>
    </div>
</template>
