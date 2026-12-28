import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createClient } from '@crumbleerp/flow'
import { z } from 'zod'
import { stages } from '../../shared/types/requests'
import type { RequestCard } from '../../shared/types/requests'
import type { requests } from '../db/schema'
import type { Client } from '@crumbleerp/flow'

type Row = typeof requests.$inferSelect
const session = z.object({ secret: z.string().min(1) })
const card = z.object({ id: z.uuid(), version: z.number().int().positive(), stage: z.enum(stages) })
let cached: { endpoint: string, secret: string, client: Client } | undefined

export async function connectFlow(endpoint: string, path: string): Promise<Client> {
    const { secret } = session.parse(JSON.parse(await readFile(path, 'utf8')))
    if (cached?.endpoint === endpoint && cached.secret === secret) return cached.client
    const client = createClient({
        endpoint, token: secret,
        fetch: (url, options) => fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(5000) }),
    })
    cached = { endpoint, secret, client }
    return client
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

export async function readCards(client: Client, rows: Pick<Row, 'sessionId' | 'updates'>[]): Promise<Map<string, RequestCard>> {
    const keys = new Map(rows.map(row => [source(row.sessionId), row]))
    const cards = new Map<string, RequestCard>()
    if (!keys.size) return cards
    const items = await client.records('requests').where('source', 'in', [...keys.keys()]).get()
    for (const item of items) {
        const row = keys.get(String(item.fields.source))
        if (row && row.updates === item.fields.updates) cards.set(row.sessionId, card.parse(item))
    }
    return cards
}
