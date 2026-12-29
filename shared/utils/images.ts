function responsive(widths: [number, number, number, number], quality: number) {
    const [base, sm, md, lg] = widths
    const options = { format: 'webp', quality }
    return {
        props: { sizes: `${base}px sm:${sm}px md:${md}px lg:${lg}px`, ...options },
        variants: widths.flatMap(size => [size, size * 2].map(width => ({ width, ...options }))),
    }
}

export const bannerImage = responsive([400, 640, 480, 640], 82)
export const screenshotImage = responsive([400, 320, 320, 320], 80)
export const videoPoster = responsive([400, 640, 768, 1280], 75)
export const thumbnailImage = { width: 160, format: 'webp', quality: 55 }

export const galleryLayers = (src: string): { width?: number, format: string, quality?: number }[] => {
    return [
        thumbnailImage,
        { width: 640, format: 'webp', quality: 75 },
        src.endsWith('.gif') ? { format: 'gif' } : { width: 1920, format: 'webp', quality: 75 },
    ]
}
