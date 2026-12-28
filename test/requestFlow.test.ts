import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { connectFlow, readCards, syncCard } from '../server/requests/flow'
import { operator } from '../server/requests/identity'
import type { Client } from '@crumbleerp/flow'

const row = {
    sessionId: randomUUID(), fields: { name: 'Ada' }, updates: 0, flowUpdates: null, createdAt: null, updatedAt: null,
}

describe('assistant request projection', () => {
    it('uses a stable fingerprint and never overwrites a newer version on replay', async () => {
        const create = vi.fn()
        const get = vi.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([{ fields: { updates: 1 } }])
        const board = { create, where: vi.fn().mockReturnValue({ get }) }
        const client = { records: () => board } as unknown as Client
        await syncCard(client, row)
        await syncCard(client, row)
        expect(create).toHaveBeenCalledTimes(1)
        const key = create.mock.calls[0]![0].fields.source
        expect(key).toMatch(/^[a-f0-9]{64}$/)
        expect(JSON.stringify(create.mock.calls)).not.toContain(row.sessionId)
        expect(board.where).toHaveBeenLastCalledWith('source', '==', key)
    })

    it('withholds actions for a stale card and only returns public workflow metadata', async () => {
        const id = randomUUID()
        const board = {
            where: (_: string, op: string, [source]: string[]) => ({
                get: async () => [{ id, version: 2, stage: 'processing', fields: { updates: 0, source } }],
            }),
        }
        const client = { records: () => board } as unknown as Client
        expect((await readCards(client, [row])).get(row.sessionId)).toEqual({ id, version: 2, stage: 'processing' })
        expect((await readCards(client, [{ ...row, updates: 1 }])).size).toBe(0)
    })
})

it.runIf(process.env.TEST_FLOW_SESSION)('preserves stage during chat updates and rejects skipped or stale transitions', async () => {
    const api = await connectFlow('http://127.0.0.1:58831/graphql', process.env.TEST_FLOW_SESSION!)
    await Promise.allSettled([syncCard(api, row), syncCard(api, row)])
    const initial = (await readCards(api, [row])).get(row.sessionId)!
    expect(initial.stage).toBe('queue')
    const user = { id: randomUUID(), username: 'Ada', role: 'admin' } as const
    const login = (account: typeof user) => operator('http://127.0.0.1:58831/graphql', process.env.TEST_FLOW_SESSION!, account)
    const admin = await login(user)
    expect(await login(user)).toBe(admin)
    const other = await login({ ...user, id: randomUUID() })
    expect(other).not.toBe(admin)
    await expect(api.record(initial.id, initial.version).pipeline('requests').move('processing')).rejects.toMatchObject({ code: 'UNAVAILABLE' })
    await expect(admin.records('requests').create({ fields: {} })).rejects.toMatchObject({ code: 'UNAVAILABLE' })
    const card = admin.record(initial.id, initial.version).pipeline('requests')
    await expect(card.move('accepted')).rejects.toMatchObject({ code: 'INVALID_TRANSITION' })
    await card.move('processing')
    await expect(card.move('processing')).rejects.toMatchObject({ code: 'CONFLICT' })
    const updated = { ...row, fields: { name: 'Ada', message: 'Follow up' }, updates: 1 }
    await syncCard(api, updated)
    await syncCard(api, row)
    const active = (await readCards(api, [updated])).get(row.sessionId)!
    expect(active).toMatchObject({ stage: 'processing', id: initial.id })
    const final = await other.record(active.id, active.version).pipeline('requests').move('accepted')
    expect(final.fields.message).toBe('Follow up')
    await expect(admin.record(final.id, final.version).pipeline('requests').move('processing')).rejects.toMatchObject({ code: 'INVALID_TRANSITION' })
})
