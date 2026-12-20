import { expect, it } from 'vitest'
import { criticalStyles } from '../server/lib/critical'

const link = '<link rel="stylesheet" href="/_nuxt/entry.hash.css" crossorigin>'
const html = `<head>${link}</head><body class="sm:flex p-4"></body>`

it('preserves responsive utilities, font URLs, base rules and a no-script stylesheet', () => {
    const css = '@font-face{src:url(./jetbrains-mono-latin.woff2)}@layer utilities{.sm\\:flex{display:flex}.p-4{padding:1rem}.unused{color:red}}body{margin:0}'
    const output = criticalStyles(html, css)
    expect(output).toContain('url(/_nuxt/jetbrains-mono-latin.woff2)')
    expect(output).toContain('.sm\\:flex{display:flex}')
    expect(output).toContain('padding:1rem')
    expect(output).toContain('margin:0')
    expect(output).not.toContain('.unused')
    expect(output).toContain(`<noscript>${link}</noscript>`)
})

it('keeps blocking CSS when extraction is unavailable', () => {
    expect(criticalStyles(html, '')).toBe(html)
    expect(criticalStyles(html, '</style>')).toBe(html)
})
