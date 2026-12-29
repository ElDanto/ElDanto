import { integer, jsonb, pgSchema, timestamp, uuid } from 'drizzle-orm/pg-core'
import type { RequestFields } from '../requests/types'

export const cv = pgSchema('cv')

export const requests = cv.table('requests', {
    sessionId: uuid('session_id').primaryKey(),
    fields: jsonb('fields').$type<RequestFields>().notNull(),
    updates: integer('updates').notNull().default(0),
    flowUpdates: integer('flow_updates'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})
