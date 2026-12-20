import { describe, expect, it, vi } from 'vitest'
import { plural } from '../shared/utils/case'
import { person, tasks } from '../shared/utils/job'
import { byPriority } from '../shared/utils/priority'
import { stack, stackFields, stackLine, stackSize } from '../shared/utils/stack'
import { bare } from '../shared/utils/url'

describe('plural', () => {
    const years = (number: number): string => plural(number, 'год', 'года', 'лет')

    it('picks the russian form by the last digits', () => {
        expect(years(1)).toBe('1 год')
        expect(years(2)).toBe('2 года')
        expect(years(5)).toBe('5 лет')
        expect(years(21)).toBe('21 год')
        expect(years(24)).toBe('24 года')
    })

    it('uses one form for every english number but 1', () => {
        expect(plural(1, 'year', 'years', 'years')).toBe('1 year')
        expect(plural(21, 'year', 'years', 'years')).toBe('21 years')
    })

    it('uses the many form for 0 and 11–19', () => {
        expect(years(0)).toBe('0 лет')
        expect(years(11)).toBe('11 лет')
        expect(years(14)).toBe('14 лет')
        expect(years(112)).toBe('112 лет')
    })

    it('handles negative numbers', () => {
        expect(years(-1)).toBe('-1 год')
        expect(years(-3)).toBe('-3 года')
    })
})

describe('byPriority', () => {
    it('sorts by priority descending, then by name', () => {
        const items = [{ name: 'b' }, { name: 'c', priority: 2 }, { name: 'a' }, { name: 'd', priority: 2 }]
        expect(items.sort(byPriority).map((item) => item.name)).toEqual(['c', 'd', 'a', 'b'])
    })
})

describe('stack', () => {
    it('lists the stack of a job by groups', () => {
        vi.stubGlobal('byPriority', byPriority)
        const skills = [['Codeception', 'testing', 100], ['Docker', 'devops', 100], ['Go', 'languages', 98], ['PHP', 'languages', 100], ['Redis', 'database', 98], ['Yii', 'backend', 97], ['Other', 'zzz', 100]] as const
        expect(stackLine(skills.map(([name, type, priority]) => ({ name, type, priority })))).toEqual(['PHP', 'Go', 'Yii', 'Redis', 'Docker', 'Codeception', 'Other'])
    })

    it('puts languages first, english last and the rest by size', () => {
        vi.stubGlobal('byPriority', byPriority)
        const groups = stack([
            { type: 'english', name: 'B2' },
            { type: 'testing', name: 'Psalm' },
            { type: 'backend', name: 'Yii' },
            { type: 'backend', name: 'Laravel', priority: 1 },
            { type: 'languages', name: 'PHP' },
        ])
        expect(groups.map((group) => group.type)).toEqual(['languages', 'backend', 'testing', 'english'])
        expect(stackSize(groups)).toBe(4)
        expect(stackFields(groups)).toEqual({ languages: ['PHP'], backend: ['Laravel', 'Yii'], testing: ['Psalm'], english: 'B2' })
        vi.unstubAllGlobals()
    })
})

describe('person', () => {
    it('joins the filled parts', () => {
        expect(person({ name: 'Имя', position: 'Engineer (Backend)' })).toBe('Имя, Engineer (Backend)')
        expect(person({ position: 'Engineer' })).toBe('Engineer')
        expect(person()).toBe('')
    })
})

describe('tasks', () => {
    it('splits paragraphs and list items', () => {
        expect(tasks('Intro\nsecond line\n\n- one\n- two\n  more')).toEqual(['Intro second line', 'one', 'two more'])
        expect(tasks()).toEqual([])
    })
})

describe('bare', () => {
    it('drops the protocol, www and the trailing slash', () => {
        expect(bare('https://www.github.com/ElDanto/')).toBe('github.com/ElDanto')
        expect(bare('mailto:a@b.c')).toBe('a@b.c')
    })
})
