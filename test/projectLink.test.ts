import { expect, it } from 'vitest'
import { projectLink } from '../app/lib/projectLink'

it.each([
    ['Flow', 'https://github.com/crumbleerp/flow', 'Flow · github.com'],
    ['Clarity', 'https://www.npmjs.com/package/@crumbleerp/clarity', 'Clarity · npmjs.com'],
    ['Крамбл', 'https://крамбл.рф', 'Крамбл · крамбл.рф'],
    ['Farrow', 'https://www.rustore.ru/catalog/app/ru.xlsft.farrow', 'Farrow · rustore.ru'],
    ['Harness', 'https://harness.xlsft.com/', 'Harness · harness.xlsft.com']
])('formats %s links with just the project name and domain', (name, url, label) => {
    expect(projectLink(name, url)).toBe(label)
})
