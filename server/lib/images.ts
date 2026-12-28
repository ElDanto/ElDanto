import { operationsGenerator } from '@nuxt/image/runtime/providers/ipx'
import { animationFor } from '../../shared/utils/animation'
import { bannerImage, galleryLayers, screenshotImage, thumbnailImage } from '../../shared/utils/images'

interface Themes { dark?: string, light?: string }

export interface ImageCatalog {
    profile?: string
    companies: Themes[]
    projects: { logo?: Themes, banner?: Themes, images?: string[] }[]
}

function variants(themes?: Themes): string[] {
    return [...new Set([themes?.dark, themes?.light].filter((src): src is string => !!src))]
}

export function imagePaths(catalog: ImageCatalog, domains: string[]): Set<string> {
    const paths = new Set<string>()
    function add(src?: string, options: Partial<Record<string, number | string>> = {}): void {
        if (!src || !src.startsWith('https://') || !URL.canParse(src) || !domains.includes(new URL(src).host)) return
        paths.add(`/_ipx/${operationsGenerator(options) || '_'}/${src}`)
    }

    add(catalog.profile, { resize: '400x400' })
    for (const company of catalog.companies) {
        for (const src of variants(company)) {
            add(src)
            if (src.endsWith('.svg')) add(src, { height: 144, format: 'webp', quality: 90 })
        }
    }
    for (const project of catalog.projects) {
        const logos = variants(project.logo)
        const format = logos.some(src => src.endsWith('.png')) ? 'webp' : undefined
        for (const src of logos) {
            add(src)
            add(src, { format, fit: 'inside', resize: '480x160' })
        }
        const banners = variants(project.banner)
        const animated = banners.some(src => src.endsWith('.gif'))
        for (const src of banners) {
            if (animationFor(src)) continue
            if (animated) add(src, { format: 'gif' })
            else for (const options of bannerImage.variants) add(src, options)
        }
        for (const src of project.images?.slice(0, 3) ?? []) {
            add(src, { format: 'webp', quality: 55, fit: 'cover', resize: '128x88' })
        }
    }
    // Prepare the heavier gallery variants after the home page and covers.
    for (const project of catalog.projects) {
        for (const src of project.images ?? []) {
            if (!src) continue
            if (animationFor(src)) add(src, thumbnailImage)
            else {
                for (const options of galleryLayers(src)) add(src, options)
                for (const options of screenshotImage.variants) add(src, options)
            }
            add(src, { height: 224, format: 'webp' })
        }
    }
    return paths
}
