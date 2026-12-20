/** Page titles and authorship: "Name, position" */
export const person = (summary?: { name?: string, position?: string }): string => [summary?.name, summary?.position].filter(Boolean).join(', ')

/** Paragraphs and list items of a description become separate tasks */
export const tasks = (markdown?: string): string[] => (markdown ?? '')
    .split(/\n\s*\n|\n(?=\s*(?:[-*+]|\d+[.)])\s)/)
    .map((item) => item.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '').replace(/^::.*$/gm, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
