import { expect, it } from 'vitest'
import { host } from '../app/lib/link'

it.each([
    ['https://github.com/crumbleerp/flow', 'github.com'],
    ['https://www.npmjs.com/package/@crumbleerp/clarity', 'npmjs.com'],
    ['https://крамбл.рф', 'крамбл.рф'],
    ['http://localhost:3000/', 'localhost:3000'],
    ['not a link', 'not a link'],
])('shows only the domain of %s', (url, label) => {
    expect(host(url)).toBe(label)
})
