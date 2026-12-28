import { describe, expect, it } from 'vitest'
import { formatDuration, formatLayoutShift } from '../app/lib/vitals'

describe('footer vitals', () => {
    it('uses milliseconds below half a second', () => {
        expect(formatDuration(0, 'en')).toBe('< 1 ms')
        expect(formatDuration(0.99, 'ru')).toBe('< 1 ms')
        expect(formatDuration(1, 'en')).toBe('1 ms')
        expect(formatDuration(270, 'en')).toBe('270 ms')
        expect(formatDuration(499, 'ru')).toBe('499 ms')
        expect(formatDuration(500, 'ru')).toBe('0,50 s')
        expect(formatDuration(1234, 'en')).toBe('1.23 s')
    })

    it('keeps CLS unitless and distinguishes tiny shifts from the threshold', () => {
        expect(formatLayoutShift(0, 'ru')).toBe('0')
        expect(formatLayoutShift(0, 'en')).toBe('0')
        expect(formatLayoutShift(0.0001, 'ru')).toBe('< 0,001')
        expect(formatLayoutShift(0.0009, 'en')).toBe('< 0.001')
        expect(formatLayoutShift(0.001, 'ru')).toBe('0,001')
        expect(formatLayoutShift(0.1234, 'en')).toBe('0.123')
    })
})
