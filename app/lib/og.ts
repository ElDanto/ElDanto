import { ornament } from './ornament'
import type { Corner } from './cuts'
import type { JsonLine, JsonPart } from './json'

// Generated images are rendered outside the page CSS, so the tokens of assets/css/theme.css are repeated here as hex
export const palettes = {
    dark: { page: '#0c0c0c', panel: '#191919', text: '#f4f4f4', dimmed: '#a3a3a3', key: '#86c9bd', string: '#fbe6a0', number: '#f48067', accent: '#1c5a53', line: .09 },
    light: { page: '#e3e4e2', panel: '#ffffff', text: '#171918', dimmed: '#575c5a', key: '#08705f', string: '#c03a20', number: '#c03a20', accent: '#08705f', line: .06 },
}

export type Palette = typeof palettes.dark

const ANGLES: Record<Corner, number> = { tl: 135, tr: 225, br: 315, bl: 45 }

// The renderers have no calc() in clip-path, a hard gradient stop cuts the corner of a block of any size
export const notch = (color: string, corner: Corner, size = 28): string =>
    `linear-gradient(${ANGLES[corner]}deg, transparent ${(size / Math.SQRT2).toFixed(2)}px, ${color} ${(size / Math.SQRT2).toFixed(2)}px)`

export const pattern = (palette: Palette, scale: number): { backgroundColor: string, backgroundImage: string, backgroundSize: string, backgroundRepeat: string } => {
    const tile = ornament(palette.key, palette.line, scale)
    return { backgroundColor: palette.page, backgroundImage: `url(${tile.src})`, backgroundSize: `${tile.width}px ${tile.height}px`, backgroundRepeat: 'repeat' }
}

export const tint = (part: JsonPart, palette: Palette): string => ({
    mark: palette.dimmed, key: palette.key, string: palette.string, number: palette.number, prose: palette.text, link: palette.string,
})[part.type]

// Punctuation sticks to the value before it, so a wrapped line never starts with a comma
export const chunks = (line: JsonLine): JsonPart[][] => line.parts.reduce<JsonPart[][]>((result, part) => {
    if (part.type === 'mark' && result.length) result.at(-1)!.push(part)
    else result.push([part])
    return result
}, [])
