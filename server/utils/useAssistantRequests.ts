import { requestRecords } from '../db/records'
import type { RequestFields } from '../requests/types'

/**
 * Заявки из чата: одна на сессию (sessionId живёт в браузере посетителя).
 * Создать и дополнить можно, удалить — нет.
 * Новая заявка и каждое её уточнение уходят наружу через useRequests (по умолчанию во все провайдеры).
 */

const FIELDS = ['name', 'email', 'phone', 'telegram', 'message'] as const
const EMAIL = /^[^\s@<>()]+@[^\s@<>()]+\.[a-zA-Z]{2,}$/
const MAX_UPDATES = 10

const clean = (fields: RequestFields): RequestFields => {
    const out: RequestFields = {}
    for (const key of FIELDS) {
        let value = fields[key]?.trim()
        if (!value) continue
        if (key === 'telegram') value = value.replace(/^(https?:\/\/)?(t\.me\/|telegram\.me\/)?@?/i, '')
        if (key === 'email' && !EMAIL.test(value)) continue
        if (key === 'phone' && value.replace(/\D/g, '').length < 7) continue
        if (value) out[key] = value
    }
    return out
}

const summarize = (fields: RequestFields) => ({
    fields,
    hasContact: [fields.email, fields.phone, fields.telegram].some(Boolean),
    missing: FIELDS.filter(key => !fields[key])
})

// доставка идёт в фоне и по очереди на сессию: сеть может тормозить или лежать,
// заявка при этом уже сохранена и посетителю отвечаем сразу, а уточнение не обгонит создание
const queues = new Map<string, Promise<void>>()

export interface RequestState { fields: RequestFields, hasContact: boolean, missing: (keyof RequestFields)[] }
export interface AssistantRequests {
    get: () => Promise<(RequestState & { exists: true }) | { exists: false }>
    create: (input: RequestFields) => Promise<{ error: 'already_exists' | 'empty' } | (RequestState & { created: true, error?: undefined })>
    update: (input: RequestFields) => Promise<{ error: 'not_found' | 'too_many_updates' } | (RequestState & { updated: boolean, error?: undefined })>
}

export const useAssistantRequests = (sessionId: string): AssistantRequests => {
    const records = requestRecords(sessionId)
    const requests = useRequests()

    const enqueue = (deliver: () => Promise<unknown>) => {
        const next = (queues.get(sessionId) ?? Promise.resolve()).then(deliver).then(() => undefined).finally(() => { if (queues.get(sessionId) === next) queues.delete(sessionId) })
        queues.set(sessionId, next)
    }

    return {
        get: async () => {
            const record = await records.read()
            return record ? { exists: true as const, ...summarize(record.fields) } : { exists: false as const }
        },
        create: async (input: RequestFields) => {
            const fields = clean(input)
            if (!Object.keys(fields).length) return { error: 'empty' as const }
            if (!await records.insert({ fields, updates: 0 })) return { error: 'already_exists' as const }
            enqueue(() => requests.create({ id: sessionId, fields }))
            return { created: true as const, ...summarize(fields) }
        },
        update: async (input: RequestFields) => {
            const patch = clean(input)
            while (true) {
                const record = await records.read()
                if (!record) return { error: 'not_found' as const }
                if (record.updates >= MAX_UPDATES) return { error: 'too_many_updates' as const }
                const fields = { ...record.fields, ...patch }
                const changed = FIELDS.filter(field => fields[field] !== record.fields[field])
                if (!changed.length) return { updated: false as const, ...summarize(fields) }
                if (!await records.update({ fields, updates: record.updates + 1 })) continue
                enqueue(() => requests.patch({ id: sessionId, fields, changed }))
                return { updated: true as const, ...summarize(fields) }
            }
        }
    }
}
