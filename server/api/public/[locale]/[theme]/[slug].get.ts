import { groq } from '@crumbleerp/clarity'
import removeMarkdown from 'remove-markdown'
import type { Corner } from '~~/app/lib/cuts'
import { lines, type JsonObject } from '~~/app/lib/json'
import { chunks, notch, palettes, pattern, tint } from '~~/app/lib/og'
import locales from '~~/i18n/locales/index'
import { pictureWidth } from '~~/server/lib/images'

// карточка для README на GitHub: ответ /health с фото, текст о себе и стек

interface ProfileData {
    summary?: { position?: string, description: string, content: string, image: string, status: string }
    skills: { type: string, name: string, priority?: number }[]
    experience: { name: string, positions: { type?: string, duration: { from: string, to?: string } }[] }[]
    telegram?: string
}

// satori-html не декодирует HTML-сущности (&amp; выводится как есть) — поэтому не экранируем, а убираем то, что ломает разметку
const esc = (value: unknown) => String(value ?? '').replace(/[<>]/g, '').replace(/"/g, '”')
const css = (style: Record<string, string | number>) => Object.entries(style)
    .map(([key, value]) => `${key.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`)}:${value}`).join(';')

/**
 * Абзац с жирными фрагментами. Satori не переносит строку внутри смешанного inline-текста,
 * поэтому раскладываем по словам во flex-wrap; слово может состоять из нескольких кусков
 * разного начертания («decisions**,**» → жирное слово + обычная запятая без пробела).
 */
const paragraph = (source: string, regular: string, bold: string, gap: string) => {
    const words: { text: string, bold: boolean }[][] = [[]]
    source.split(/\*\*(.+?)\*\*/).forEach((run, index) => {
        const isBold = index % 2 === 1
        const text = removeMarkdown(run, { stripListLeaders: false, gfm: true })
        text.split(/(\s+)/).forEach((piece) => {
            if (!piece) return
            if (/^\s+$/.test(piece)) { if (words.at(-1)!.length) words.push([]); return }
            words.at(-1)!.push({ text: piece, bold: isBold })
        })
    })
    return `<div style="${css({ display: 'flex', flexWrap: 'wrap', columnGap: gap })}">${words.filter(word => word.length).map(word =>
        `<div style="display:flex">${word.map(part =>
            `<span style="${css(part.bold ? { color: bold, fontWeight: 700 } : { color: regular })}">${esc(part.text)}</span>`).join('')}</div>`
    ).join('')}</div>`
}

export default defineCachedBinaryHandler(async (event) => {

    const config = useRuntimeConfig().public
    const [locale, theme] = [
        getRouterParam(event, 'locale'),
        getRouterParam(event, 'theme')
    ]
    // throw, а не return: иначе объект ошибки уйдёт в бинарный кэш как тело ответа
    if (!locale || !config.locales.includes(locale)) throw createError({ status: 400, message: 'Locale is undefined' })
    if (!theme || !config.themes.includes(theme)) throw createError({ status: 400, message: 'Theme is undefined' })

    if (!/^image\.(svg|png)$/.test(getRouterParam(event, 'slug') ?? '')) throw createError({ status: 404, message: 'Unknown picture' })

    const timing = useTiming(event)
    const client = useClarity()
    // только то, что реально рисуется на картинке
    const data = await timing('cms', () => client.fetch<ProfileData>(groq`{
        "summary": *[_type == "summary"][0]{
            "position": position[$locale],
            "description": description[$locale],
            "content": content[$locale],
            "image": image.asset->url,
            "status": status[$locale],
        },
        "skills": *[_type == "skill"] | order(type asc, name asc) { type, name, priority },
        "experience": *[_type == "experience"]{
            "name": name[$locale],
            "positions": positions[]{ "type": type[$locale], duration } | order(duration.from desc),
        } | order(positions[0].duration.from desc),
        "telegram": *[_type == "link" && id == "telegram"][0].to,
    }`, { locale }))

    const t = locales[locale as keyof typeof locales]
    const c = palettes[theme as keyof typeof palettes]
    const summary = data.summary
    if (!summary) throw createError({ status: 503, message: 'The CMS has no summary' })
    const experience = data.experience ?? []

    const groups = stack(data.skills ?? [])
    const company = experience.find(item => item.positions.some(position => !position.duration.to))
    const position = company?.positions.find(item => !item.duration.to)
    const from = experience.at(-1)?.positions.at(-1)?.duration.from

    const health: JsonObject = {
        position: summary.position?.length ? summary.position : undefined,
        status: summary.status || undefined,
        uptime: from ? useExperience(event, from, experience.at(0)?.positions.at(0)?.duration.to).duration() : undefined,
        runtime: groups.find(group => group.type === 'languages')?.items,
        deps: stackSize(groups) || undefined,
        deployed: company && position ? { company: company.name, type: position.type, since: useExperience(event, position.duration.from).period().split(' — ')[0] } : undefined,
        web: bare(config.site.url),
        telegram: data.telegram ? `@${data.telegram.split('/').at(-1)}` : undefined,
    }
    const bio = ((summary.content ?? '').replace(/^\s*# +[^\n]+/, '').trim() || summary.description || '').replace(/^::.*$/gm, '').trim()

    const gap = 11
    const char = 11.4 // ширина знака при кегле 19
    const block = (corner: Corner, style: Record<string, string | number>, content: string, size = 28) =>
        `<div style="${css({ display: 'flex', backgroundImage: notch(c.panel, corner, size), ...style })}">${content}</div>`

    const answer = (path: string, corner: Corner, action?: string) => block(corner, { justifyContent: 'space-between', alignItems: 'center', padding: action ? '11px 12px' : '11px 26px 11px 12px' }, `
        <div style="display:flex;align-items:center">
            <span style="${css({ backgroundImage: notch(c.accent, corner, 10), color: '#ffffff', fontWeight: 700, padding: '3px 17px', marginRight: 12 })}">GET</span>
            <span>${path}</span>
        </div>
        <div style="display:flex;align-items:center">
            <span style="${css({ color: c.key, fontWeight: 700 })}">200 OK</span>
            ${action ? `<span style="${css({ backgroundImage: notch(c.accent, corner, 15), color: '#ffffff', fontWeight: 700, padding: '3px 28px', marginLeft: 22 })}">${esc(action)}</span>` : ''}
        </div>`, 22)

    const json = (value: JsonObject, corner: Corner, style: Record<string, string | number> = {}) => block(corner, { flexDirection: 'column', padding: '18px 24px 18px 0', ...style },
        lines(value).map((line, index) => `
            <div style="display:flex">
                <span style="${css({ display: 'flex', flexShrink: 0, justifyContent: 'flex-end', width: 42, marginRight: 22 + line.level * 2 * char, color: c.dimmed })}">${index + 1}</span>
                <div style="display:flex;flex-wrap:wrap;flex:1 1 0;min-width:0">${chunks(line).map(chunk =>
        `<div style="display:flex">${chunk.map(part => // пробел в конце satori съедает, вместо него отступ; кавычки остаются прямыми
            `<span style="${css({ color: tint(part, c), marginRight: part.text.endsWith(' ') ? char : 0 })}">${part.text.replace(/[<>]/g, '').trim()}</span>`).join('')}</div>`).join('')}</div>
            </div>`).join(''))

    const photo = summary.image ? `
        <div style="${css({ display: 'flex', width: 400, marginRight: gap, flexShrink: 0 })}">
            <img src="${esc(summary.image)}" width="400" height="500" style="${css({ width: 400, height: 500, objectFit: 'cover', clipPath: 'polygon(80px 0px, 400px 0px, 400px 500px, 0px 500px, 0px 80px)' })}"/>
        </div>` : ''

    const about = bio ? block('bl', { flexDirection: 'column', padding: '20px 26px', gap: 10 }, `
        <span style="font-weight:700">${t.sections.summary}</span>
        ${bio.split(/\n\s*\n/).filter(Boolean).map(text => paragraph(text.replace(/\n/g, ' '), c.text, c.text, '0.6em')).join('')}`) : ''

    return useSatori(event, timing).render(/* html*/`
        <div style="${css({ ...pattern(c, 1.4), display: 'flex', flexDirection: 'column', width: '100%', padding: 26, gap, color: c.text, fontFamily: 'CV Mono', fontSize: 19, lineHeight: '31px' })}">
            ${answer('/health', 'tr', t.labels.contact_me)}
            <div style="display:flex">
                ${photo}
                ${json(health, 'br', { flex: '1 1 0', minWidth: 0, minHeight: 500, justifyContent: 'center' })}
            </div>
            ${about}
            ${groups.length ? `${answer('/stack', 'tr')}${json(stackFields(groups), 'bl')}` : ''}
        </div>
    `)
}, {
    maxAge: 3600,
    // Without it the GitHub image proxy keeps the README picture for a year.
    cacheControl: 'public, max-age=3600',
    getKey: (event) => {
        const query = getQuery(event)
        return [
            'og:v6',
            getRouterParam(event, 'locale') ?? 'unknown',
            getRouterParam(event, 'theme') ?? 'unknown',
            getRouterParam(event, 'slug') ?? 'unknown',
            String(pictureWidth(query.width))
        ].join(':')
    }
})
