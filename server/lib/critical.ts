import { parse } from 'postcss'

const entry = /<link rel="stylesheet" href="(\/_nuxt\/[\w.-]+\.css)" crossorigin>/

export function criticalStyles(html: string, css: string): string {
    if (!entry.test(html) || !css || /<\/style/i.test(css)) return html
    const classes = new Set(['dark', 'light'])
    for (const match of html.matchAll(/\bclass="([^"]+)"/g)) {
        for (const token of match[1]!.split(/\s+/)) classes.add(token)
    }

    // Only remove rules with a definite, absent class. Keep base rules, layers and variables.
    const root = parse(css)
    root.walkRules(rule => {
        if (rule.selector.includes(',')) return
        const first = /^\.((?:[\w-]|\\[^\da-fA-F])+)(?=[:[\s>+~.]|$)/.exec(rule.selector)?.[1]
        if (first && !classes.has(first.replace(/\\(.)/g, '$1'))) rule.remove()
    })
    root.walkAtRules('font-face', rule => {
        if (!rule.toString().includes('jetbrains-mono-')) rule.remove()
    })
    const critical = root.toString().replaceAll('url(./', 'url(/_nuxt/').replaceAll('url(../', 'url(/')
    return html.replace(entry, tag => {
        const deferred = tag.replace(' crossorigin>', ' crossorigin media="print" onload="this.media=\'all\'">')
        return `<style>${critical}</style>${deferred}<noscript>${tag}</noscript>`
    })
}
