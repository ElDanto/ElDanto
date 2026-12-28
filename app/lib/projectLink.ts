const adapt = (delta: number, points: number, first: boolean): number => {
    let d = first ? Math.floor(delta / 700) : Math.floor(delta / 2)
    d += Math.floor(d / points)
    let k = 0
    while (d > 455) {
        d = Math.floor(d / 35)
        k += 36
    }
    return k + Math.floor(36 * d / (d + 38))
}

const decodeLabel = (label: string): string => {
    if (!label.startsWith('xn--')) return label
    const input = label.slice(4)
    const digit = (code: number): number => code >= 97 && code <= 122 ? code - 97 : code >= 48 && code <= 57 ? code - 22 : 36
    let output = '', index = 0, n = 128, i = 0, bias = 72
    const delimiter = input.lastIndexOf('-')
    if (delimiter >= 0) {
        output = input.slice(0, delimiter)
        index = delimiter + 1
    }
    while (index < input.length) {
        const oldi = i
        let w = 1
        for (let k = 36; ; k += 36) {
            if (index >= input.length) throw new Error('Invalid punycode')
            const d = digit(input.charCodeAt(index++))
            if (d >= 36) throw new Error('Invalid punycode digit')
            i += d * w
            const t = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias
            if (d < t) break
            w *= 36 - t
        }
        bias = adapt(i - oldi, output.length + 1, oldi === 0)
        n += Math.floor(i / (output.length + 1))
        i %= output.length + 1
        output = `${output.slice(0, i)}${String.fromCodePoint(n)}${output.slice(i)}`
        i++
    }
    return output
}

const host = (link: string): string => {
    try {
        const url = new URL(link)
        const name = url.hostname.replace(/^www\./, '').split('.').map(decodeLabel).join('.')
        return `${name}${url.port ? `:${url.port}` : ''}`
    } catch { return link }
}

export const projectLink = (name: string, url: string): string => `${name} · ${host(url)}`
