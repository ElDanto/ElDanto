import { expect, it } from 'vitest'
import { profileWords } from '../server/lib/profile'

it('keeps italic emphasis around a bold introduction and its punctuation', () => {
    expect(profileWords('***Software Engineer**. Основной фокус*')).toEqual([
        [{ text: 'Software', bold: true, italic: true }],
        [{ text: 'Engineer', bold: true, italic: true }, { text: '.', bold: false, italic: true }],
        [{ text: 'Основной', bold: false, italic: true }],
        [{ text: 'фокус', bold: false, italic: true }]
    ])
})

it('keeps literal stars and link labels without leaking emphasis', () => {
    expect(profileWords('_x_ [y](https://example.org) `a*b` \\*')).toEqual([
        [{ text: 'x', bold: false, italic: true }],
        [{ text: 'y', bold: false, italic: false }],
        [{ text: 'a*b', bold: false, italic: false }],
        [{ text: '*', bold: false, italic: false }]
    ])
})
