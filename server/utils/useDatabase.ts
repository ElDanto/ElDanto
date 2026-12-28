import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { z } from 'zod'
import { requests } from '../db/schema'
import type { RequestRecord } from '../requests/types'

async function connect(url: string) {
    const client = postgres(url, { max: 1, connect_timeout: 5, onnotice: () => undefined })
    try {
        // Nitro starts multiple workers. Closing this connection releases the migration lock.
        await client`select pg_advisory_lock(hashtext('cv.requests.migrations'))`
        const db = drizzle(client)
        await migrate(db, { migrationsFolder: './server/db/migrations', migrationsSchema: 'cv_migrations' })
        const legacy = useStorage<RequestRecord>('chat:requests')
        for (const sessionId of await legacy.getKeys()) {
            if (!z.uuid().safeParse(sessionId).success) continue
            const record = await legacy.getItem(sessionId)
            if (!record?.fields) continue
            await db.insert(requests).values({
                sessionId, fields: record.fields, updates: record.updates ?? 0, createdAt: null, updatedAt: null,
            }).onConflictDoNothing()
        }
    } finally {
        await client.end()
    }
    return drizzle(postgres(url, { max: 2, connect_timeout: 5, idle_timeout: 30 }))
}

let connection: ReturnType<typeof connect> | undefined

export function useDatabase(): { open: () => ReturnType<typeof connect>, close: () => Promise<void> } {
    const { databaseUrl } = useRuntimeConfig()
    return {
        async open() {
            if (!databaseUrl) throw createError({ statusCode: 503 })
            return connection ??= connect(databaseUrl).catch(error => {
                connection = undefined
                throw error
            })
        },
        async close() {
            const db = await connection
            connection = undefined
            await db?.$client.end()
        }
    }
}
