import { dirname, join } from 'node:path'
import { FlowError } from '@crumbleerp/flow'
import { connectFlow, flowClient } from './flow'
import type { AdminUser } from '../../shared/types/admin'
import type { Client } from '@crumbleerp/flow'

interface Session {
    issuer: Client
    client: Promise<Client>
    until: number
}

const sessions = new Map<string, Session>()

// Called only after a fresh Clarity authorization. Never accept an identity from the request body.
export async function operator(endpoint: string, file: string, user: AdminUser): Promise<Client> {
    if (!user.id || !user.username || !['admin', 'root'].includes(user.role)) throw new FlowError('Access denied', 'FORBIDDEN')
    const issuer = await connectFlow(endpoint, join(dirname(file), 'issuer.json'))
    const key = JSON.stringify([user.id, user.username])
    const existing = sessions.get(key)
    if (existing?.issuer === issuer && existing.until > Date.now()) return existing.client
    for (const [id, entry] of sessions) {
        if (entry.until <= Date.now()) sessions.delete(id)
    }
    const client = issuer.login({
        external: String(user.id), profile: { name: user.username }, scope: ['operator'], ttl: 900,
    }).then(session => flowClient(endpoint, session.secret))
    sessions.set(key, { issuer, client, until: Date.now() + 840000 })
    try {
        return await client
    } catch (error) {
        if (sessions.get(key)?.client === client) sessions.delete(key)
        throw error
    }
}
