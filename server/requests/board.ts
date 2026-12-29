import { z } from 'zod'
import { stages } from '../../shared/types/requests'
import type { BoardItem } from '../../shared/types/requests'
import type { Client } from '@crumbleerp/flow'

const text = z.string().nullish().transform(value => value ?? undefined)
const entry = z.object({
    id: z.uuid(), version: z.number().int().positive(), stage: z.enum(stages), placement: z.uuid(),
    position: z.string().regex(/^-?\d+(\.\d+)?$/),
    fields: z.object({
        source: z.string().min(1), updates: z.number().int().nonnegative(), received: text, revised: text,
        name: text, email: text, telegram: text, phone: text, message: text,
    }),
})

// Flow positions are exact decimals. Repeated midpoint inserts can exceed JS number precision.
function rank(position: string, scale: number) {
    const [whole, fraction = ''] = position.split('.')
    return BigInt(whole + fraction.padEnd(scale, '0'))
}

export async function readBoard(client: Client, search?: string): Promise<BoardItem[]> {
    const rows: z.infer<typeof entry>[] = []
    const size = 250
    const query = client.records('requests').orderBy('source').limit(size)
    let cursor: string | undefined
    for (;;) {
        const page = await (cursor ? query.where('source', '>', cursor) : query).get()
        for (const item of page) {
            const row = entry.parse(item)
            cursor = row.fields.source
            const { name, phone, email, telegram, message } = row.fields
            if (!search || [name, phone, email, telegram, message].join(' ').toLowerCase().includes(search.toLowerCase())) rows.push(row)
        }
        if (page.length < size) break
    }
    const scale = rows.reduce((max, row) => Math.max(max, row.position.split('.')[1]?.length ?? 0), 0)
    return rows.map(row => ({ row, rank: rank(row.position, scale) }))
        .sort((a, b) => a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0)
        .map(({ row }) => {
            const { id, version, stage, placement } = row
            const { name, phone, email, telegram, message, updates, revised, received } = row.fields
            return {
                card: { id, version, stage, placement }, fields: { name, phone, email, telegram, message },
                updates, updatedAt: revised ?? received,
            }
        })
}
