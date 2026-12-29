import { expect, it } from 'vitest'
import { allowedOptions, imagePaths, pictureWidth } from '../server/lib/images'
import { videoPoster } from '../shared/utils/images'

const domains = ['cdn.example']
const base = 'https://cdn.example/assets/'

it('warms both themes once with Nuxt Image modifier order and 1x/2x sizes', () => {
    const dark = `${base}dark.png`
    const light = `${base}light.png`
    const logo = `${base}logo.svg`
    const paths = imagePaths({
        profile: `${base}photo.webp`,
        companies: [{ dark: logo }],
        projects: [{ banner: { dark, light }, logo: { light: logo, dark: logo } }],
    }, domains)
    expect(paths.has(`/_ipx/s_400x400/${base}photo.webp`)).toBe(true)
    expect(paths.has(`/_ipx/f_webp&q_82&fit_cover&s_660x820/${base}photo.webp`)).toBe(true)
    expect(paths.has(`/_ipx/_/${logo}`)).toBe(true)
    expect(paths.has(`/_ipx/fit_inside&s_480x160/${logo}`)).toBe(true)
    for (const src of [dark, light]) {
        for (const width of [400, 480, 640, 800, 960, 1280]) {
            expect(paths.has(`/_ipx/w_${width}&f_webp&q_82/${src}`)).toBe(true)
        }
    }
    expect(paths.size).toBe(17)
})

it('includes offscreen gallery layers and keeps original animations', () => {
    const gif = `${base}animation.gif`
    const shot = `${base}shot.png`
    const paths = imagePaths({
        companies: [],
        projects: [{ banner: { dark: gif }, images: [gif, gif, gif, shot, 'https://other.example/file'].map(src => ({ src })) }],
    }, domains)
    expect(paths.has(`/_ipx/f_gif/${gif}`)).toBe(true)
    expect(paths.has(`/_ipx/w_1920&f_webp&q_75/${gif}`)).toBe(false)
    expect(paths.has(`/_ipx/w_1920&f_webp&q_75/${shot}`)).toBe(true)
    for (const src of [gif, shot]) {
        for (const key of ['w_160&f_webp&q_55', 'w_640&f_webp&q_75', 'w_800&f_webp&q_80', 'h_224&f_webp']) {
            expect(paths.has(`/_ipx/${key}/${src}`)).toBe(true)
        }
    }
    expect([...paths].filter(path => path.includes('fit_cover'))).toEqual([`/_ipx/f_webp&q_55&fit_cover&s_128x88/${gif}`])
    expect([...paths].every(path => path.includes(base))).toBe(true)
})

it('accepts only the modifiers the site uses, within a sane size', () => {
    expect(allowedOptions({})).toBe(true)
    expect(allowedOptions({ f: 'webp', q: '82', fit: 'cover', s: '660x820' })).toBe(true)
    expect(allowedOptions({ w: '2048', f: 'webp' })).toBe(true)
    for (const options of [{ w: '16000' }, { s: '9000x10' }, { w: 'x' }, { w: '0' }, { enlarge: 'true' }, { blur: '100' }]) {
        expect(allowedOptions(options as unknown as Record<string, string>)).toBe(false)
    }
})

it('rounds the width of a picture up to a known one', () => {
    expect([undefined, '', 'x', '1', '600', '601', '99999'].map(pictureWidth)).toEqual([2000, 2000, 2000, 600, 600, 1200, 2000])
})

it('sizes desktop video posters to cover the full project width', () => {
    expect(videoPoster.props.sizes).toBe('400px sm:640px md:768px lg:1280px')
})

it('warms only still previews for CMS videos', () => {
    const banner = `${base}banner.webp`
    const shot = `${base}shot.webp`
    const paths = imagePaths({
        companies: [],
        projects: [{ banner: { dark: banner }, thumbnailVideo: `${base}cover.mp4`, images: [{ src: shot, video: `${base}shot.mp4` }] }],
    }, domains)
    expect([...paths].some(path => path.includes('.mp4') || path.includes('s_1024x480'))).toBe(false)
    for (const src of [banner, shot]) {
        for (const width of [400, 640, 768, 800, 1280, 1536, 2560]) {
            expect(paths.has(`/_ipx/w_${width}&f_webp&q_75/${src}`)).toBe(true)
        }
    }
    expect(paths.has(`/_ipx/w_160&f_webp&q_55/${shot}`)).toBe(true)
})
