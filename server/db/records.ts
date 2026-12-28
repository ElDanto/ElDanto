import { and, eq } from 'drizzle-orm'
import { requests } from './schema'
import type { RequestRecord } from '../requests/types'

export function requestRecords(sessionId: string): {
    read: () => Promise<RequestRecord | undefined>
    insert: (record: RequestRecord) => Promise<boolean>
    update: (record: RequestRecord) => Promise<boolean>
} {
    const legacy = useStorage<RequestRecord>('chat:requests')
    const configured = !!useRuntimeConfig().databaseUrl
    const matches = eq(requests.sessionId, sessionId)
    return {
        async read(): Promise<RequestRecord | undefined> {
            if (!configured) return await legacy.getItem(sessionId) ?? undefined
            const db = await useDatabase().open()
            const [record] = await db.select().from(requests).where(matches)
            return record
        },
        async insert(record: RequestRecord) {
            if (!configured) {
                if (await legacy.hasItem(sessionId)) return false
                await legacy.setItem(sessionId, record)
                return true
            }
            const db = await useDatabase().open()
            const rows = await db.insert(requests).values({ sessionId, ...record }).onConflictDoNothing().returning()
            return !!rows.length
        },
        async update(record: RequestRecord) {
            if (!configured) {
                await legacy.setItem(sessionId, record)
                return true
            }
            const db = await useDatabase().open()
            const rows = await db.update(requests).set({ ...record, updatedAt: new Date() })
                .where(and(matches, eq(requests.updates, record.updates - 1))).returning()
            return !!rows.length
        }
    }
}
