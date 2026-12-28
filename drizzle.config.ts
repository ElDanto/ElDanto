import { defineConfig } from 'drizzle-kit'

export default defineConfig({
    dialect: 'postgresql',
    schema: './server/db/schema.ts',
    out: './server/db/migrations',
    schemaFilter: ['cv'],
    migrations: { schema: 'cv_migrations' },
})
