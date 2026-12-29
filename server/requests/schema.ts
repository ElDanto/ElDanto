import { z } from 'zod'
import type { RequestFields } from './types'

export const requestFieldsSchema = z.object({
    name: z.string().trim().max(100).optional().describe('How to address the visitor: person or company name'),
    email: z.string().trim().max(120).optional().describe('E-mail of the visitor'),
    phone: z.string().trim().max(32).optional().describe('Phone number of the visitor'),
    telegram: z.string().trim().max(64).optional().describe('Telegram nickname of the visitor'),
    message: z.string().trim().max(1000).optional().describe('Short summary of what the visitor wants (task, vacancy, question)')
}) satisfies z.ZodType<RequestFields>
