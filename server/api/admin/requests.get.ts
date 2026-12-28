import { desc, sql } from 'drizzle-orm'
import { z } from 'zod'
import { requests } from '../../db/schema'

const query = z.object({
    page: z.coerce.number().int().min(1).max(1000000).default(1),
    search: z.string().trim().max(100).optional(),
})

export default defineEventHandler(async event => {
    await useAdmin(event).authorize()
    const { page, search } = await getValidatedQuery(event, query.parse)
    const db = await useDatabase().open()
    const size = 30
    const { fields, updates, createdAt, updatedAt, sessionId } = requests
    const matches = search ? sql`strpos(lower(concat_ws(' ', ${fields}->>'name', ${fields}->>'email',
        ${fields}->>'telegram', ${fields}->>'phone', ${fields}->>'message')), lower(${search})) > 0` : undefined
    const [items, total] = await Promise.all([
        db.select({ fields, updates, createdAt, updatedAt }).from(requests).where(matches)
            .orderBy(sql`${updatedAt} desc nulls last`, desc(sessionId)).limit(size).offset((page - 1) * size),
        db.$count(requests, matches),
    ])
    return {
        items: items.map(item => ({ ...item, createdAt: item.createdAt ?? undefined, updatedAt: item.updatedAt ?? undefined })),
        total, hasMore: page * size < total,
    }
})
