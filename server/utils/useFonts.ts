import type { Font } from 'satori'

// JetBrains Mono, static files with Latin and Cyrillic: satori, takumi and Word do not read the variable font of the site
const files = {
    'mono-regular': { name: 'CV Mono', weight: 400 },
    'mono-bold': { name: 'CV Mono', weight: 700 },
} as const

export const useFonts = (): { load: () => Promise<(Font & { data: Buffer })[]> } => {
    const storage = useStorage('assets:fonts')

    async function load(): Promise<(Font & { data: Buffer })[]> {
        return await Promise.all(Object.entries(files).map(async ([file, font]) => {
            const data = await storage.getItemRaw<Uint8Array>(`${file}.ttf`)
            if (!data) throw new Error(`Font ${file} not found`)
            return { ...font, style: 'normal' as const, data: Buffer.from(data) }
        }))
    }

    return { load }
}
