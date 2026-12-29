import { operationsGenerator } from '@nuxt/image/runtime/providers/ipx'
import { bannerImage, galleryLayers, screenshotImage, thumbnailImage, videoPoster } from '../../shared/utils/images'

interface Themes { dark?: string, light?: string }

export interface ImageCatalog {
    profile?: string
    companies: Themes[]
    projects: { logo?: Themes, banner?: Themes, thumbnailVideo?: string, images?: GalleryImage[] }[]
}

const MODIFIERS = new Set(['w', 'h', 's', 'f', 'q', 'fit'])
const MAX_SIDE = 4096

/** The address of an image is public: only what the site itself asks for, so nobody can order a picture that eats all the memory. */
export function allowedOptions(options: Record<string, string>): boolean {
    return Object.entries(options).every(([key, value]) => MODIFIERS.has(key)
        && (!['w', 'h', 's'].includes(key) || value.split('x').every(side => /^\d+$/.test(side) && Number(side) > 0 && Number(side) <= MAX_SIDE)))
}

const WIDTHS = [600, 1200, 2000]

/** Every width is a separate render in the cache, so there are only a few of them. */
export function pictureWidth(value: unknown): number {
    const wanted = Number.parseInt(String(value ?? ''))
    return WIDTHS.find(width => width >= wanted) ?? WIDTHS.at(-1)!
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
    add(catalog.profile, { format: 'webp', quality: 82, fit: 'cover', resize: '660x820' })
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
            if (project.thumbnailVideo) {
                for (const options of videoPoster.variants) add(src, options)
            } else if (animated) add(src, { format: 'gif' })
            else for (const options of bannerImage.variants) add(src, options)
        }
        for (const { src } of project.images?.slice(0, 3) ?? []) {
            add(src, { format: 'webp', quality: 55, fit: 'cover', resize: '128x88' })
        }
    }
    // Prepare the heavier gallery variants after the home page and covers.
    for (const project of catalog.projects) {
        for (const { src, video } of project.images ?? []) {
            if (!src) continue
            if (video) {
                add(src, thumbnailImage)
                for (const options of videoPoster.variants) add(src, options)
            } else {
                for (const options of galleryLayers(src)) add(src, options)
                for (const options of screenshotImage.variants) add(src, options)
            }
            add(src, { height: 224, format: 'webp' })
        }
    }
    return paths
}
