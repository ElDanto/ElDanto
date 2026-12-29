// Months of work, counted the way the site does: May 2023 to July 2025 is 2 years 2 months.
// The assistant gets them ready made, a model adds up dates with mistakes.
const index = (value: string): number => {
    const [year, month] = value.split('-').map(Number)
    return year! * 12 + (month ?? 1) - 1
}

const current = (): number => {
    const now = new Date()
    return now.getFullYear() * 12 + now.getMonth()
}

export function monthRange(from: string, to?: string | null): [number, number] {
    const start = index(from)
    return [start, Math.max(start + 1, to ? index(to) : current())]
}

export function inWords(total: number): string {
    const years = Math.floor(total / 12)
    const months = total % 12
    return [years && `${years} year${years > 1 ? 's' : ''}`, months && `${months} month${months > 1 ? 's' : ''}`].filter(Boolean).join(' ')
}

export function monthsBetween(from: string, to?: string | null): string {
    const [start, end] = monthRange(from, to)
    return inWords(end - start)
}
