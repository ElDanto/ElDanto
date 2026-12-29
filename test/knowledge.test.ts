import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { monthsBetween } from '../server/lib/months'
import { useKnowledge } from '../server/utils/useAssistantKnowledge'
import type { AssistantData } from '../server/utils/useAssistantData'

beforeEach(() => { vi.useFakeTimers({ now: new Date('2026-12-29') }) })
afterEach(() => { vi.useRealTimers() })

const position = (from: string, to: string | undefined, skills: string[]) => ({ name: 'Developer', from, to, skills })
const data = {
    skills: [],
    projects: [],
    experience: [
        { id: 'now', name: 'Now', positions: [position('2026-10-01', undefined, ['Go', 'Kubernetes'])] },
        { id: 'second', name: 'Second', positions: [position('2025-12-01', '2026-04-01', ['PHP'])] },
        { id: 'first', name: 'First', positions: [position('2025-10-01', '2025-12-01', ['PHP'])] },
    ],
} as unknown as AssistantData

it('counts months the way the site does', () => {
    expect(monthsBetween('2023-05-01', '2025-07-01')).toBe('2 years 2 months')
    expect(monthsBetween('2026-10-01')).toBe('2 months')
    expect(monthsBetween('2024-01-01', '2025-01-01')).toBe('1 year')
})

it('adds up positions with a technology without counting a shared month twice', () => {
    expect(useKnowledge(data).tech('k8s').duration).toBe('2 months')
    expect(useKnowledge(data).tech('php').duration).toBe('6 months')
    expect(useKnowledge(data).tech('rust').duration).toBeUndefined()
})

it('warns when some positions have no stack, the sum is then only a part of the experience', () => {
    expect(useKnowledge(data).tech('php').note).toBeUndefined()
    const partial: AssistantData = { ...data, experience: [...data.experience, { id: 'empty', name: 'Empty', positions: [position('2021-03-01', '2023-05-01', [])] }] }
    expect(useKnowledge(partial).tech('php').note).toContain('Empty')
})
