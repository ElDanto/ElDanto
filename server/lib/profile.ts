import MarkdownIt from 'markdown-it'

const md = new MarkdownIt()

interface Fragment { text: string, bold: boolean, italic: boolean }

// Satori переносит целые слова во flex-wrap. Пунктуация и смена начертания не разрывают слово.
export function profileWords(source: string): Fragment[][] {
    const words: Fragment[][] = []
    let word: Fragment[] = []
    let bold = 0, italic = 0
    for (const token of md.parseInline(source, {})[0]?.children ?? []) {
        if (token.tag === 'strong') bold += token.nesting
        if (token.tag === 'em') italic += token.nesting
        if (token.type === 'softbreak' || token.type === 'hardbreak') word = []
        if (!['text', 'code_inline', 'image'].includes(token.type)) continue
        for (const text of token.content.split(/(\s+)/)) {
            if (!text) continue
            if (/^\s/.test(text)) {
                word = []
                continue
            }
            if (!word.length) words.push(word)
            word.push({ text, bold: bold > 0, italic: italic > 0 })
        }
    }
    return words
}
