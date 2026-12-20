export interface JsonLink { $link: string, to: string }
export interface JsonProse { $prose: string }
export interface JsonObject { [key: string]: JsonValue }
export type JsonValue = string | number | undefined | JsonLink | JsonProse | JsonValue[] | JsonObject

export interface JsonPart { type: 'mark' | 'key' | 'string' | 'number' | 'prose' | 'link', text: string, to?: string }
export interface JsonLine { level: number, key?: string, parts: JsonPart[] }

// longer values do not share a line with their neighbours
const LONG = 48

const mark = (text: string): JsonPart => ({ type: 'mark', text })

function scalar(value: JsonValue): JsonPart | undefined {
    if (typeof value === 'string') return { type: 'string', text: `"${value}"` }
    if (typeof value === 'number') return { type: 'number', text: String(value) }
    if (!value || Array.isArray(value)) return undefined
    if ('$link' in value) return { type: 'link', text: `"${value.$link as string}"`, to: value.to as string }
    if ('$prose' in value) return { type: 'prose', text: `"${value.$prose as string}"` }
    return undefined
}

// Splits a value into highlighted lines the way an API explorer prints a response. Missing and empty fields are skipped.
export function lines(value: JsonValue, level = 0, key?: string, last = true): JsonLine[] {
    const head = key === undefined ? [] : [{ type: 'key', text: `"${key}"` } as const, mark(': ')]
    const tail = last ? [] : [mark(',')]
    const single = scalar(value)
    if (single) return [{ level, key, parts: [...head, single, ...tail] }]

    if (Array.isArray(value)) {
        const items = value.filter((item) => (item ?? '') !== '')
        const parts = items.map(scalar)
        if (parts.every((part) => part && part.type !== 'prose' && part.text.length <= LONG)) {
            const inline = parts.flatMap((part, index) => [...(index ? [mark(', ')] : []), part!])
            return [{ level, key, parts: [...head, mark('['), ...inline, mark(']'), ...tail] }]
        }
        return [
            { level, key, parts: [...head, mark('[')] },
            ...items.flatMap((item, index) => lines(item, level + 1, undefined, index === items.length - 1)),
            { level, parts: [mark(']'), ...tail] },
        ]
    }

    const entries = Object.entries(value ?? {}).filter(([, item]) => (item ?? '') !== '')
    return [
        { level, key, parts: [...head, mark('{')] },
        ...entries.flatMap(([name, item], index) => lines(item as JsonValue, level + 1, name, index === entries.length - 1)),
        { level, parts: [mark('}'), ...tail] },
    ]
}
