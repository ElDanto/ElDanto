interface Span {
    active: number
    start: number
    duration: number
}

export function createPageTiming(): { begin(name: 'cms' | 'images'): () => void, header(): string } {
    const start = performance.now()
    const spans = new Map<string, Span>()

    return {
        // Parallel queries and logo variants overlap. Count their wall time only once.
        begin(name: 'cms' | 'images') {
            const span = spans.get(name) ?? { active: 0, start: 0, duration: 0 }
            spans.set(name, span)
            if (!span.active++) span.start = performance.now()
            return () => {
                if (!--span.active) span.duration += performance.now() - span.start
            }
        },
        header() {
            const entries = [...spans].map(([name, span]) => `${name};dur=${span.duration.toFixed(1)}`)
            return [...entries, `ssr;dur=${(performance.now() - start).toFixed(1)}`].join(', ')
        },
    }
}
