import { and, eq, isNull, lt, or } from 'drizzle-orm'
import { requests } from '../db/schema'
import { connectFlow, syncCard } from '../requests/flow'
import { operator } from '../requests/identity'
import type { AdminUser } from '../../shared/types/admin'
import type { RequestProvider } from '../requests/types'
import type { Client } from '@crumbleerp/flow'

export function useRequestFlow(): {
    enabled: boolean
    operator: (user: AdminUser) => Promise<Client>
    sync: (id?: string) => Promise<void>
    } {
    const { flow, databaseUrl } = useRuntimeConfig()
    const enabled = Boolean(databaseUrl && flow.endpoint && flow.session)
    const client = () => connectFlow(flow.endpoint, flow.session)
    return {
        enabled, operator: user => operator(flow.endpoint, flow.session, user),
        async sync(id) {
            if (!enabled) return
            const db = await useDatabase().open()
            const { sessionId, updates, flowUpdates } = requests
            const pending = or(isNull(flowUpdates), lt(flowUpdates, updates))
            const rows = await db.select().from(requests).where(and(pending, id ? eq(sessionId, id) : undefined)).limit(30)
            if (!rows.length) return
            const api = await client()
            for (const row of rows) {
                try {
                    await syncCard(api, row)
                    await db.update(requests).set({ flowUpdates: row.updates })
                        .where(and(eq(sessionId, row.sessionId), eq(updates, row.updates)))
                } catch {
                    // A concurrent writer may have created or moved the same card. Retry from the latest snapshot.
                    console.warn('[requests] Flow sync pending')
                }
            }
        },
    }
}

export function useFlowProvider(): RequestProvider<'flow'> {
    const flow = useRequestFlow()
    const deliver = async ({ id }: { id: string }) => {
        try {
            await flow.sync(id)
        } catch {
            throw new Error('Flow synchronization unavailable')
        }
    }
    return { name: 'flow', enabled: flow.enabled, create: deliver, patch: deliver }
}
