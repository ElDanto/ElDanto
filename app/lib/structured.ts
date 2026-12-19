export function structured(data: Record<string, unknown>): string {
    return JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c')
}
