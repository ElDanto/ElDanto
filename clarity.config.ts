import { defineClarityConfig } from '@crumbleerp/clarity/nuxt'
import { schema } from './schema/index.ts'

export default defineClarityConfig({
    endpoint: 'http://localhost:3001/content',
    dataset: 'cv',
    publishSchema: false,
    token: '',
    schema,
})
