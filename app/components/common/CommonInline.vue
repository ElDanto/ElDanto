<script setup lang="ts">
    import type { ObjectDirective } from 'vue'

    defineOptions({ inheritAttrs: false })
    const props = defineProps<{
        src: string | ThemedImage
        alt: string
    }>()

    const image = useImage()
    const sources = new Map<string, { src: string, width?: number, height?: number }>()

    // Keep the SSR src during hydration without duplicating the bytes in the Nuxt payload.
    const vSource: ObjectDirective<HTMLImageElement, string> = {
        getSSRProps: ({ value }) => sources.get(value) ?? { src: image(value) },
        mounted(element, { value }) {
            if (!element.hasAttribute('src')) element.src = image(value)
        },
    }

    const variants = computed<string[]>(() => {
        if (typeof props.src === 'string') return [props.src]
        const { dark, light } = props.src
        return [...new Set([dark, light].filter((src): src is string => !!src))]
    })

    if (import.meta.server) {
        const finish = useRequestEvent()?.context.pageTiming?.begin('images')
        const limit = 16 * 1024
        await Promise.all(variants.value.map(async (src) => {
            const url = image(src)
            if (!url.startsWith('/_ipx/_/https://') || !/\.svg$/i.test(src)) return
            try {
                const svg = await $fetch<ArrayBuffer>(url, { responseType: 'arrayBuffer', retry: 0, timeout: 500 })
                const dimensions = /viewBox=["'][-.\d]+[ ,]+[-.\d]+[ ,]+([.\d]+)[ ,]+([.\d]+)["']/i.exec(Buffer.from(svg).toString('utf8', 0, 1024))
                const size = dimensions ? { width: Math.round(Number(dimensions[1])), height: Math.round(Number(dimensions[2])) } : {}
                if (svg.byteLength <= limit) {
                    sources.set(src, { ...size, src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}` })
                    return
                }
                // Some SVG exports contain a high-resolution embedded bitmap.
                const preview = image(src, { height: 144, format: 'webp', quality: 90 })
                const webp = await $fetch<ArrayBuffer>(preview, { responseType: 'arrayBuffer', retry: 0, timeout: 500 })
                if (webp.byteLength <= limit) sources.set(src, { ...size, src: `data:image/webp;base64,${Buffer.from(webp).toString('base64')}` })
            } catch {
                // Keep the regular image URL if IPX is temporarily unavailable.
            }
        }))
        finish?.()
    }
</script>

<template>
    <img
        v-for="(src, index) in variants"
        :key="src"
        v-bind="$attrs"
        v-source="src"
        :alt="props.alt"
        :class="variants.length > 1 && (index ? 'dark:hidden' : 'hidden dark:block')"
    >
</template>
