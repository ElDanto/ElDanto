export function formatDuration(ms: number, locale: string): string {
    if (ms < 1) return '< 1 ms'
    if (ms < 500) return `${Math.round(ms)} ms`
    return `${(ms / 1000).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} s`
}

export function formatLayoutShift(value: number, locale: string): string {
    if (value === 0) return '0'
    const minimum = 0.001
    const score = Math.max(value, minimum).toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
    return value < minimum ? `< ${score}` : score
}
