/** "Backend-разработчик (проект)" keeps the kind of employment in brackets */
export const job = (name?: string): { title: string, type?: string } => {
    const match = /^(.*?)\s*\(([^()]+)\)\s*$/.exec(name ?? '')
    return match ? { title: match[1]!, type: match[2]! } : { title: name ?? '' }
}

/** Paragraphs and list items of a description become separate tasks */
export const tasks = (markdown?: string): string[] => (markdown ?? '')
    .split(/\n\s*\n|\n(?=\s*(?:[-*+]|\d+[.)])\s)/)
    .map((item) => item.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '').replace(/^::.*$/gm, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
