import { FlowError } from '@crumbleerp/flow'
import { z } from 'zod'
import { readBoard } from '../../requests/board'

const query = z.object({ search: z.string().trim().max(100).optional() })

export default defineEventHandler(async event => {
    const user = await useAdmin(event).authorize()
    const { search } = await getValidatedQuery(event, query.parse)
    const flow = useRequestFlow()
    if (!flow.enabled) throw createError({ statusCode: 503 })
    try {
        const items = await readBoard(await flow.operator(user), search)
        return { workflow: 'ready', items, total: items.length }
    } catch (error) {
        if (error instanceof FlowError && ['FORBIDDEN', 'UNAVAILABLE', 'UNAUTHENTICATED'].includes(error.code)) {
            throw createError({ statusCode: 403 })
        }
        throw createError({ statusCode: 503 })
    }
})
