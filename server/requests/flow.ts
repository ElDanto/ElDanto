import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createClient } from '@crumbleerp/flow'
import { z } from 'zod'
import type { requests } from '../db/schema'
import type { Client } from '@crumbleerp/flow'

type Row = typeof requests.$inferSelect
const session = z.object({ secret: z.string().min(1) })
const clients = new Map<string, { endpoint: string, secret: string, client: Client }>()

export async function connectFlow(endpoint: string, path: string): Promise<Client> {
    const { secret } = session.parse(JSON.parse(await readFile(path, 'utf8')))
    const cached = clients.get(path)
    if (cached?.endpoint === endpoint && cached.secret === secret) return cached.client
    const client = flowClient(endpoint, secret)
    clients.set(path, { endpoint, secret, client })
    return client
}

export function flowClient(endpoint: string, secret: string): Client {
    return createClient({
        endpoint, token: secret,
        fetch: (url, options) => fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(5000) }),
    })
}

// A chat session ID grants access to the conversation. Only send its fingerprint to Flow.
function source(sessionId: string) {
    return createHash('sha256').update(sessionId).digest('hex')
}

export async function syncCard(client: Client, row: Row): Promise<void> {
    const board = client.records('requests')
    const key = source(row.sessionId)
    const [current] = await board.where('source', '==', key).get()
    const fields = { ...row.fields, updates: row.updates, revised: row.updatedAt?.toISOString() }
    if (!current) {
        await board.create({ fields: { ...fields, source: key, received: row.createdAt?.toISOString() } })
    } else if (Number(current.fields.updates) < row.updates) {
        await client.record(current.id, current.version).pipeline('requests').edit(fields)
    }
}
