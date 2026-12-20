<script setup lang="ts">
    import { useCmsStore } from '~/stores/cms'

    const props = defineProps<{
        id: string
    }>()
    const { locale } = useI18n()
    const cmsStore = useCmsStore()
    const image = useImage()
    const colorMode = useColorMode()
    const nuxtApp = useNuxtApp()

    const { data } = await cmsStore.readme(() => props.id)

    const cover = computed<{ format: string, sizes?: string, quality?: number, densities?: string }>(() => {
        const thumbnail = data.value?.thumbnail
        if ([thumbnail?.dark, thumbnail?.light].some(src => src?.endsWith('.gif'))) {
            return { format: 'gif', densities: '1x' }
        }
        return { sizes: '400px sm:640px md:768px lg:1000px', format: 'webp', quality: 82 }
    })

    const theme = computed<'dark' | 'light'>(() => colorMode.value === 'light' ? 'light' : 'dark')
    const ratio = computed<number | undefined>(() => {
        const ratios = data.value?.thumbnailRatio
        return ratios?.[theme.value] ?? ratios?.dark ?? ratios?.light
    })

    const thumbnail = data.value?.thumbnail
    const src = thumbnail?.[theme.value] ?? thumbnail?.dark ?? thumbnail?.light
    if (src && (import.meta.server || !nuxtApp.isHydrating)) {
        const { sizes, densities, format, quality } = cover.value
        // IPX serializes modifiers in insertion order. Match NuxtImg's width-first URL.
        const candidate = image.getSizes(src, { sizes, densities, modifiers: { width: undefined, format, quality } })
        if (import.meta.server) {
            if (!thumbnail?.dark || !thumbnail.light || thumbnail.dark === thumbnail.light) {
                useHead({ link: [{ rel: 'preload', as: 'image', imagesrcset: candidate.srcset, imagesizes: candidate.sizes, fetchpriority: 'high' }] })
            }
        } else {
            const banner = new Image()
            banner.fetchPriority = 'high'
            if (candidate.sizes) banner.sizes = candidate.sizes
            banner.srcset = candidate.srcset
            // Keep navigation responsive when the image host stalls.
            await Promise.race([banner.decode().catch(() => undefined), new Promise<void>(resolve => setTimeout(resolve, 1200))])
        }
    }

    const tags = computed<string[]>(() => [...new Set([...data.value?.tags ?? []])])

    const pair = 'grid grid-cols-pair'
    const key = 'relative text-dimmed after:absolute after:left-ch-9 after:text-line after:content-["="]'
    const value = 'col-start-3 m-0 min-w-0 wrap-anywhere text-default/78'
    const adapt = (delta: number, points: number, first: boolean): number => {
        let d = first ? Math.floor(delta / 700) : Math.floor(delta / 2)
        d += Math.floor(d / points)
        let k = 0
        while (d > 455) {
            d = Math.floor(d / 35)
            k += 36
        }
        return k + Math.floor(36 * d / (d + 38))
    }
    const decodeLabel = (label: string): string => {
        if (!label.startsWith('xn--')) return label
        const input = label.slice(4)
        const digit = (code: number): number => code >= 97 && code <= 122 ? code - 97 : code >= 48 && code <= 57 ? code - 22 : 36
        let output = '', index = 0, n = 128, i = 0, bias = 72
        const delimiter = input.lastIndexOf('-')
        if (delimiter >= 0) {
            output = input.slice(0, delimiter)
            index = delimiter + 1
        }
        while (index < input.length) {
            const oldi = i
            let w = 1
            for (let k = 36; ; k += 36) {
                if (index >= input.length) throw new Error('Invalid punycode')
                const d = digit(input.charCodeAt(index++))
                if (d >= 36) throw new Error('Invalid punycode digit')
                i += d * w
                const t = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias
                if (d < t) break
                w *= 36 - t
            }
            bias = adapt(i - oldi, output.length + 1, oldi === 0)
            n += Math.floor(i / (output.length + 1))
            i %= output.length + 1
            output = `${output.slice(0, i)}${String.fromCodePoint(n)}${output.slice(i)}`
            i++
        }
        return output
    }
    const host = (link: string): string => {
        try {
            const url = new URL(link)
            const name = url.hostname.split('.').map(decodeLabel).join('.')
            return `${name}${url.port ? `:${url.port}` : ''}`
        } catch { return link }
    }
</script>

<template>
    <LayoutSection v-if="data" name="readme" :contact="false" :title="`\0d{/${locale}#projects}~/projects/${data.id} \0p$ \0ocat \0sreadme.md`" class="border-t-0!">

        <div v-if="data.thumbnail?.dark || data.thumbnail?.light" class="relative border-b border-default">
            <CommonImage
                :src="data.thumbnail"
                :alt="data.name"
                v-bind="cover"
                :style="{ aspectRatio: ratio ? `auto ${ratio}` : undefined }"
                fetchpriority="high"
                skeleton="absolute! inset-0"
                class="block h-auto w-full bg-default"
            />
        </div>

        <div class="grid gap-px bg-border lg:grid-cols-2">
            <div class="flex min-w-0 flex-col justify-center gap-3 bg-default p-8 max-sm:p-4">
                <h1 class="leading-tight! max-sm:text-3xl!">{{ data.name }}</h1>
                <MDC v-if="data.description" :value="data.description" class="md max-w-prose *:my-0!"/>
            </div>

            <div class="flex min-w-0 flex-col justify-center gap-0.5 bg-default p-8 text-terminal/6.5 max-sm:text-compact/5.5 max-sm:p-4">
                <CommonHighlight :text="`\0p[project] \0c# project.conf`"/>
                <dl class="m-0">
                    <div v-if="data.repo" :class="pair">
                        <dt :class="key">repo</dt>
                        <dd :class="value">
                            <NuxtLink :to="`https://github.com/${data.repo}`" target="_blank" class="terminal-link">{{ data.repo }}</NuxtLink>
                        </dd>
                    </div>
                    <div v-if="data?.license" :class="pair">
                        <dt :class="key">license</dt>
                        <dd :class="value" class="text-primary!">"{{ data?.license }}"</dd>
                    </div>
                    <div v-if="data?.links?.length" :class="pair">
                        <dt :class="key">links</dt>
                        <dd :class="value">
                            <template v-for="(link, index) in data?.links" :key="link"><NuxtLink :to="link" target="_blank" class="terminal-link">{{ data.name }} · {{ host(link) }}</NuxtLink><span v-if="index < (data?.links?.length ?? 0) - 1" class="text-comment">, </span></template>
                        </dd>
                    </div>
                    <div v-if="tags.length" :class="pair">
                        <dt :class="key">tags</dt>
                        <dd :class="value"><CommonHighlight :text="`\0c[${tags.map((tag) => `\0s${tag}`).join('\0c, ')}\0c]`"/></dd>
                    </div>
                    <div v-if="data?.stack" :class="pair">
                        <dt :class="key">stack</dt>
                        <dd :class="value">{{ data?.stack }} <a href="#stack" class="terminal-link ml-ch">[+] stack.tsv</a></dd>
                    </div>
                </dl>
            </div>
        </div>
    </LayoutSection>
</template>
