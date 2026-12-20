<script setup lang="ts">
    const props = defineProps<{
        images: string[]
        label: string
    }>()
    const index = defineModel<number>({ required: true })

    const strip = useTemplateRef<HTMLElement>('strip')

    const methods = {
        reveal(value: number): void {
            const element = strip.value
            const item = element?.children[value] as HTMLElement | undefined
            if (!element || !item) return
            const left = item.offsetLeft - element.offsetLeft
            if (left < element.scrollLeft) element.scrollTo({ left, behavior: 'smooth' })
            else if (left + item.offsetWidth > element.scrollLeft + element.clientWidth) element.scrollTo({ left: left + item.offsetWidth - element.clientWidth, behavior: 'smooth' })
        },
    }

    watch(index, (value) => nextTick(() => methods.reveal(value)))
</script>

<template>
    <div v-if="props.images.length > 1" ref="strip" class="flex max-w-full shrink-0 gap-2.5 overflow-x-auto max-sm:gap-2">
        <button
            v-for="(src, i) in props.images"
            :key="i"
            type="button"
            :aria-label="`${props.label} ${i + 1}`"
            :aria-pressed="index === i"
            :data-cut="i % 2 ? 'bl' : 'tr'"
            class="cut cut-small w-32 shrink-0 overflow-hidden bg-panel p-1 max-sm:w-24 aria-pressed:bg-accent"
            @click="index = i"
        >
            <NuxtImg :src="src" width="160" height="90" densities="1x" fit="cover" format="webp" quality="55" loading="lazy" decoding="async" fetchpriority="low" alt="" draggable="false" class="aspect-video w-full object-cover"/>
        </button>
    </div>
</template>
