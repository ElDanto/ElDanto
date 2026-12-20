import { describe, expect, it } from 'vitest'
import { corner } from '../app/lib/cuts'
import { lines } from '../app/lib/json'
import { plain } from '../app/lib/markdown'
import { structured } from '../app/lib/structured'
import { uuid } from '../app/lib/uuid'

describe('plain', () => {
    it('strips markdown', () => {
        expect(plain('**bold** and [link](https://example.com)')).toBe('bold and link')
    })

    it('keeps escaped characters', () => {
        expect(plain('\\*\\*\\* not bold')).toBe('*** not bold')
    })

    it('returns an empty string for undefined', () => {
        expect(plain(undefined)).toBe('')
    })
})

describe('lines', () => {
    const print = (value: Parameters<typeof lines>[0]) => lines(value).map((line) => '  '.repeat(line.level) + line.parts.map((part) => part.text).join(''))

    it('prints a value as JSON and skips missing fields', () => {
        const printed = print({ position: 'dev', status: undefined, deps: 29, runtime: ['PHP', 'Go'], deployed: { company: 'Beget' } })
        expect(printed).toEqual(['{', '  "position": "dev",', '  "deps": 29,', '  "runtime": ["PHP", "Go"],', '  "deployed": {', '    "company": "Beget"', '  }', '}'])
        expect(JSON.parse(printed.join('\n'))).toEqual({ position: 'dev', deps: 29, runtime: ['PHP', 'Go'], deployed: { company: 'Beget' } })
    })

    it('gives every task its own line and keeps links clickable', () => {
        expect(print({ tasks: [{ $prose: 'one' }, { $prose: 'two' }] })).toEqual(['{', '  "tasks": [', '    "one",', '    "two"', '  ]', '}'])
        expect(lines({ links: [{ $link: 'github', to: 'https://github.com' }] })[1]?.parts.find((part) => part.type === 'link')).toMatchObject({ text: '"github"', to: 'https://github.com' })
    })
})

describe('corner', () => {
    it('never cuts two neighbours on the same side', () => {
        for (let index = 0; index < 12; index++) expect(corner(index)[1]).not.toBe(corner(index + 1)[1])
    })
})

describe('uuid', () => {
    const pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

    it('generates a v4 uuid', () => {
        expect(uuid()).toMatch(pattern)
    })

    it('falls back to getRandomValues without randomUUID', () => {
        const original = crypto.randomUUID
        Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true })
        try {
            expect(uuid()).toMatch(pattern)
        } finally {
            Object.defineProperty(crypto, 'randomUUID', { value: original, configurable: true })
        }
    })
})

describe('structured', () => {
    it('preserves CMS content without closing the JSON-LD script', () => {
        const name = '</script><p>Vue & Nuxt</p>'
        const json = structured({ name })
        expect(json).not.toContain('<')
        expect(JSON.parse(json)).toEqual({ '@context': 'https://schema.org', name })
    })
})
