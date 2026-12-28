import { FlowError } from '@crumbleerp/flow'
import { z } from 'zod'
import { stages } from '../../../shared/types/requests'

const move = z.object({
    id: z.uuid(),
    version: z.number().int().positive(),
    stage: z.enum(stages),
    position: z.union([
        z.object({ before: z.uuid() }).strict(),
        z.object({ after: z.uuid() }).strict(),
        z.object({ edge: z.enum(['first', 'last']) }).strict(),
    ]).optional(),
}).strict()

export default defineEventHandler(async event => {
    const user = await useAdmin(event).authorize()
    const { id, version, stage, position } = await readValidatedBody(event, move.parse)
    const flow = useRequestFlow()
    if (!flow.enabled) throw createError({ statusCode: 503 })
    try {
        const api = await flow.operator(user)
        const next = await api.record(id, version).pipeline('requests').move(stage, { position })
        return { id: next.id, version: next.version, stage: next.stage }
    } catch (error) {
        if (error instanceof FlowError) {
            if (['FORBIDDEN', 'UNAVAILABLE', 'UNAUTHENTICATED'].includes(error.code)) throw createError({ statusCode: 403 })
            if (error.code === 'NOT_FOUND') throw createError({ statusCode: 404 })
            if (['CONFLICT', 'INVALID_POSITION', 'INVALID_TRANSITION'].includes(error.code)) throw createError({ statusCode: 409 })
        }
        throw createError({ statusCode: 503 })
    }
})
