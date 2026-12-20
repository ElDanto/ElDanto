// Languages first, spoken English last, the rest by size
const ORDER: Record<string, number> = { languages: -1, english: 1 }

export const stack = (skills: { type: string, name: string, priority?: number }[] = []): { type: string, items: string[] }[] => {
    const groups = new Map<string, { name: string, priority?: number }[]>()
    for (const skill of skills) groups.set(skill.type, [...groups.get(skill.type) ?? [], skill])
    return [...groups]
        .sort(([a, left], [b, right]) => (ORDER[a] ?? 0) - (ORDER[b] ?? 0) || right.length - left.length || a.localeCompare(b))
        .map(([type, items]) => ({ type, items: [...items].sort(byPriority).map((skill) => skill.name) }))
}

export const stackSize = (groups: { type: string, items: string[] }[]): number =>
    groups.reduce((total, group) => total + (group.type === 'english' ? 0 : group.items.length), 0)

/** The same groups as fields of a JSON response: English is a level, not a list */
export const stackFields = (groups: { type: string, items: string[] }[]): Record<string, string | string[]> =>
    Object.fromEntries(groups.map((group) => [group.type, group.type === 'english' && group.items.length === 1 ? group.items[0]! : group.items]))
