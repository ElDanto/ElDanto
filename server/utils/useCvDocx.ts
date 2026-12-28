import { groq } from '@crumbleerp/clarity'
import { renderAsync } from '@resvg/resvg-js'
import {
    BorderStyle, CharacterSet, Document, ExternalHyperlink, HorizontalPositionRelativeFrom, ImageRun, Packer, Paragraph,
    LineRuleType, UnderlineType, ShadingType, Tab, TabStopType, TextRun, VerticalPositionRelativeFrom,
    type ParagraphChild, type TabStopDefinition
} from 'docx'
import MarkdownIt from 'markdown-it'
import type { H3Event } from 'h3'
import locales from '~~/i18n/locales'

interface CvData {
    summary: { title: string, description: string, content: string, image: string, status: string }
    skills: { type: string, name: string, priority?: number }[]
    experience: {
        name: string, link?: string, logo?: string
        positions: { name: string, description?: string, duration: { from: string, to?: string }, skills?: { name: string }[] }[]
    }[]
    links: Record<string, { label: string, to: string } | null>
}

const ACCENT = useRuntimeConfig().public.theme.accent.replace('#', '').toUpperCase()

const color = {
    text: '000000', value: '383838', dimmed: '595959', comment: '767676', border: 'C2C2C2', bg: 'FFFFFF',
    primary: ACCENT, success: '00BC7D', warning: 'FF6900', error: 'FF2056', info: '00B8DB', purple: 'AD46FF',
    amber: 'FE9A00', indigo: '615FFF'
}
const FONT = 'Cascadia Code'

// A4 без полей, внутренний отступ 5 мм в твипах.
const PAGE = { width: 11906, height: 16838 }
const PADDING = 284
const SECTION_GAP = 102
const SIZE = { body: 14, small: 12, heading: 15 } // полупункты
const LINE = 240 // межстрочный, 240 = одинарный

const md = new MarkdownIt()

const SETTINGS_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
    + '<w:embedTrueTypeFonts/><w:displayBackgroundShape/><w:evenAndOddHeaders w:val="false"/>'
    + '<w:compat><w:compatSetting w:val="15" w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word"/></w:compat>'
    + '</w:settings>'

// --- примитивы ---

interface RunStyle { color?: string, bold?: boolean, italics?: boolean, size?: number, fill?: string }
const run = (text: string, style: RunStyle = {}) => new TextRun({ text, font: FONT, size: style.size ?? SIZE.body, color: style.color ?? color.value, bold: style.bold, italics: style.italics, shading: style.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: style.fill } : undefined })
// ссылки — акцентным синим с подчёркиванием, как ссылки на сайте
const link = (text: string, href: string, style: RunStyle = {}) => new ExternalHyperlink({ link: href, children: [new TextRun({
    text, font: FONT, size: style.size ?? SIZE.body, color: color.primary, bold: style.bold,
    underline: { type: UnderlineType.SINGLE, color: color.primary },
})] })
/** Pages добавляет отступ между абзацами, игнорируя spacing; строки внутри одного абзаца (через перенос) идут плотно */
// у переноса — размер абзаца: без него Pages считает высоту по шрифту по умолчанию, и первая строка отходит дальше остальных
const lines = (rows: ParagraphChild[][], size = SIZE.small) => rows.flatMap((row, index) =>
    index ? [new TextRun({ text: '', break: 1, size, font: FONT }), ...row] : row)
// межстрочный интервал точный (1.3 от кегля абзаца): «авто» Pages считает по метрикам Cascadia Code — выходит ~1.5
interface ParaOptions {
    after?: number, before?: number, indent?: { left?: number, right?: number, hanging?: number }
    keepNext?: boolean, size?: number, factor?: number, lineHeight?: number, atLeast?: boolean
    tabs?: TabStopDefinition[]
}
const para = (children: ParagraphChild[], options: ParaOptions = {}) => new Paragraph({
    children,
    indent: options.indent,
    keepNext: options.keepNext,
    tabStops: options.tabs,
    spacing: options.atLeast
        ? { before: options.before ?? 0, after: options.after ?? 0, line: 20, lineRule: LineRuleType.AT_LEAST }
        : { before: options.before ?? 0, after: options.after ?? 0, line: options.lineHeight ?? Math.round((options.size ?? SIZE.body) * 10 * (options.factor ?? 1.3)), lineRule: LineRuleType.EXACT },
    // размер знака абзаца — иначе Pages считает высоту строки по шрифту по умолчанию
    run: { size: options.size ?? SIZE.small },
})

const verticalPadding = () => new Paragraph({
    spacing: { before: 0, after: 0, line: PADDING, lineRule: LineRuleType.EXACT },
})

// Декоративная команда не должна попадать в текст при копировании резюме.
const experienceCommand = async (uptime: string, fontFiles: string[]) => {
    const width = 480, height = 12
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
        <text x="0" y="9" font-family="${FONT}" font-size="${SIZE.body * 2 / 3}" xml:space="preserve">`
        + `<tspan font-weight="bold" font-size="${SIZE.heading * 2 / 3}">~/experience</tspan>`
        + `<tspan fill="#${color.primary}">  $</tspan> echo <tspan fill="#${color.info}">"($DURATION)"</tspan>`
        + `<tspan fill="#${color.dimmed}"> &amp;&amp;</tspan> cat <tspan fill="#${color.success}">experience.conf</tspan>`
        + `<tspan fill="#${color.comment}">  (${uptime})</tspan></text></svg>`
    const image = await renderAsync(svg, {
        font: { fontFiles, loadSystemFonts: false },
        fitTo: { mode: 'zoom', value: 5 },
    })
    return new ImageRun({ type: 'png', data: image.asPng(), transformation: { width, height } })
}

const tab = () => new TextRun({ children: [new Tab()], font: FONT, size: SIZE.body })
// Граница абзаца следует за отступами текста, поэтому у разделителя свой абзац без отступов.
const divider = () => new Paragraph({
    keepNext: true,
    border: { top: { style: BorderStyle.SINGLE, size: 6, color: color.border, space: 0 } },
    spacing: { before: SECTION_GAP, after: 0, line: SECTION_GAP, lineRule: LineRuleType.EXACT },
})

/**
 * Таблица шрифтов: Cascadia Code со встроенными начертаниями. Если встроенный шрифт не подхватился,
 * Word подбирает замену по altName/panose/family/pitch — указываем моноширинный Courier New
 */
const fontTableXml = (regularKey: string, boldKey: string) => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<w:fonts xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
    + `<w:font w:name="${FONT}"><w:altName w:val="Courier New"/><w:panose1 w:val="020B0609020000020004"/><w:charset w:val="00"/><w:family w:val="modern"/><w:pitch w:val="fixed"/>`
    + `<w:embedRegular r:id="rId1" w:fontKey="{${regularKey}}"/><w:embedBold r:id="rId2" w:fontKey="{${boldKey}}"/></w:font>`
    + '<w:font w:name="Courier New"><w:panose1 w:val="02070309020205020404"/><w:charset w:val="00"/><w:family w:val="modern"/><w:pitch w:val="fixed"/></w:font>'
    + '</w:fonts>'

// --- markdown → runs/абзацы (жирный, курсив, ссылки, код) ---

const inlineRuns = (source: string, base: RunStyle = {}): ParagraphChild[] => {
    const tokens = md.parseInline(source, {})[0]?.children ?? []
    const out: ParagraphChild[] = []
    let bold = 0, italics = 0, href: string | undefined
    for (const token of tokens) {
        const style = { ...base, bold: base.bold === true || bold > 0 ? true : undefined, italics: italics > 0 || undefined, color: bold > 0 && !base.color ? color.text : base.color }
        if (token.type === 'strong_open') bold++
        else if (token.type === 'strong_close') bold--
        else if (token.type === 'em_open') italics++
        else if (token.type === 'em_close') italics--
        else if (token.type === 'link_open') href = token.attrGet('href') ?? undefined
        else if (token.type === 'link_close') href = undefined
        else if (token.type === 'softbreak' || token.type === 'hardbreak') out.push(run(' ', style))
        else if (token.type === 'text' || token.type === 'code_inline') {
            out.push(href ? link(token.content, href, { ...style, color: color.primary }) : run(token.content, style))
        }
    }
    return out
}

interface Block { kind: 'paragraph' | 'list' | 'quote' | 'heading', items: string[] }
/** Разбор markdown на блоки верхнего уровня: абзац, список (по пунктам), цитата, заголовок */
const blocks = (source: string): Block[] => {
    const result: Block[] = []
    const tokens = md.parse(source.replace(/^::.*$/gm, ''), {})
    let depth = 0
    let current: Block | undefined
    for (const token of tokens) {
        if (token.type === 'bullet_list_open' || token.type === 'ordered_list_open') { if (!depth) result.push(current = { kind: 'list', items: [] }); depth++ }
        else if (token.type === 'bullet_list_close' || token.type === 'ordered_list_close') { depth--; if (!depth) current = undefined }
        else if (token.type === 'blockquote_open') { if (!depth) result.push(current = { kind: 'quote', items: [] }); depth++ }
        else if (token.type === 'blockquote_close') { depth--; if (!depth) current = undefined }
        else if (token.type === 'heading_open' && !depth) result.push(current = { kind: 'heading', items: [] })
        else if (token.type === 'paragraph_open' && !depth) result.push(current = { kind: 'paragraph', items: [] })
        else if (token.type === 'inline' && current) current.items.push(token.content)
    }
    return result.filter(block => block.items.length)
}

// --- картинки ---

const toRaster = async (src: string, height: number) => {
    const response = await useNitroApp().localFetch(`/_ipx/h_${height}&f_png/${src}`)
    if (!response.ok || response.headers.get('content-type') !== 'image/png') return undefined
    const data = Buffer.from(await response.arrayBuffer())
    return { data, type: 'png' as const, width: data.readUInt32BE(16), height: data.readUInt32BE(20) }
}

const bareUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

// --- сборка ---

export const useCvDocx = (event: H3Event): { build: () => Promise<Buffer>, cached: () => Promise<Buffer> } => {
    const fonts = useFonts()

    async function build(): Promise<Buffer> {
        const locale = getRouterParam(event, 'locale') as keyof typeof locales
        if (!locale || !(locale in locales)) throw createError({ status: 400, message: 'Locale is undefined' })
        const t = locales[locale]
        const config = useRuntimeConfig().public

        const data = await useClarity().fetch<CvData>(groq`{
        "summary": *[_type == "summary"][0]{
            "title": title[$locale],
            "description": description[$locale],
            "content": content[$locale],
            "image": image.asset->url,
            "status": status[$locale],
        },
        "skills": *[_type == "skill"] | order(type asc, name asc) { type, name, priority },
        "experience": *[_type == "experience"]{
            link,
            "name": name[$locale],
            "positions": positions[]{
                "name": name[$locale],
                "description": coalesce(description[$locale], descriptionShort[$locale]),
                "skills": skills[]->{ name, priority } | order(coalesce(priority, 0) desc, name asc),
                duration,
            } | order(duration.from desc),
            "logo": logo.light.asset->url,
        } | order(positions[0].duration.from desc),
        "links": {
            "hh": *[_type == "link" && id == "hh"][0] { "label": label[$locale], to },
            "github": *[_type == "link" && id == "github"][0] { "label": label[$locale], to },
            "linkedin": *[_type == "link" && id == "linkedin"][0] { "label": label[$locale], to },
        },
    }`, { locale })

        const summary = data.summary
        const experience = data.experience ?? []
        const total = (from?: string, to?: string) => from ? useExperience(event, from, to) : undefined
        const range = (from: string, to?: string) => useExperience(event, from, to).period().split(' / ')[0]!

        // шапка в docx тонкая: опыт важнее карточки кандидата
        const titleMatch = (summary.title || '').match(/^(.*?)\s*\(([^()]+)\)\s*$/)
        const identity = titleMatch ? { role: titleMatch[1]!, user: titleMatch[2]! } : { role: summary.title || '', user: '' }
        const groups = Object.entries(Object.groupBy(data.skills ?? [], skill => skill.type))
            .map(([type, items]) => ({ type, items: [...items!].sort(byPriority) }))
            .filter(group => group.items.length)
            .sort((a, b) => b.items.length - a.items.length)
        const uptime = total(experience.at(-1)?.positions?.at(-1)?.duration?.from, experience.at(0)?.positions?.at(0)?.duration?.to)?.duration() ?? ''
        const links = Object.values(data.links ?? {}).filter(item => !!item?.to) as { label: string, to: string }[]
        const small = { size: SIZE.small }

        // картинки грузим параллельно: фото и логотипы
        const [photo, logos, [regular, bold]] = await Promise.all([
            summary.image ? toRaster(summary.image, 200).catch(() => undefined) : undefined,
            Promise.all(experience.map(company => company.logo ? toRaster(company.logo, 112).catch(() => undefined) : undefined)),
            Promise.all([fonts.load('Cascadia Code', 400), fonts.load('Cascadia Code', 700)]),
        ])

        const children: Paragraph[] = [verticalPadding()]
        const photoPx = 68
        const indent = { left: PADDING, right: PADDING }
        const contacts = [
            ...(config.site.url ? [{ label: t.profile.web, to: config.site.url }] : []),
            ...links,
        ]
        const gap = () => run('  ', small)
        const portrait = photo ? [new ImageRun({
            type: photo.type, data: photo.data, transformation: { width: photoPx, height: photoPx },
            floating: {
                horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: PADDING * 635 },
                verticalPosition: { relative: VerticalPositionRelativeFrom.PARAGRAPH, offset: 0 },
            },
        })] : []
        children.push(para(lines([
            [
                ...portrait,
                run(identity.user || identity.role, { color: color.text, bold: true, size: SIZE.heading }),
                ...(identity.user ? [run(`  ${identity.role}`, { color: color.text })] : []),
            ],
            [
                ...(uptime ? [run(`# ${t.sections.experience.toLowerCase()}: ${uptime}`, { ...small, color: color.primary })] : []),
                ...(summary.status ? [run(`  # ${summary.status}`, { ...small, color: color.comment })] : []),
            ],
            ...(summary.description ? [inlineRuns(summary.description, small)] : []),
            contacts.flatMap((item, index) => [...(index ? [gap()] : []), link(bareUrl(item.to), item.to, small)]),
        ]), { size: SIZE.heading, indent: { left: PADDING + (photo ? photoPx * 15 + 200 : 0), right: PADDING }, after: SECTION_GAP + 60 }))

        if (groups.length) children.push(divider(), para(groups.flatMap((group, index) => [
            ...(index ? [gap()] : []),
            run(group.type, { ...small, color: color.warning }),
            ...group.items.flatMap(skill => [gap(), run(skill.name, small)]),
        ]), { size: SIZE.small, indent, factor: 1.45 }))

        if (experience.length) {
            const command = await experienceCommand(uptime, [regular.file, bold.file])
            children.push(divider(), para([command], { keepNext: true, atLeast: true, indent }))
        }

        // Табуляция и выступ первой строки оставляют поля и значения в одном текстовом потоке.
        const key = PADDING + 340, equals = key + 1100, value = equals + 190
        const leftTab = (position: number): TabStopDefinition => ({ type: TabStopType.LEFT, position })
        const fieldPrefix = (label: string) => label ? [run(label, { color: color.dimmed }), tab(), ...(label === '[[position]]' ? [] : [run('=', { color: color.border })]), tab()] : []
        const field = (label: string, runs: ParagraphChild[], options: ParaOptions = {}) => {
            children.push(para([
                ...fieldPrefix(label),
                ...runs,
            ], {
                indent: { left: value, hanging: label ? value - key : 0, right: PADDING },
                tabs: [leftTab(equals), leftTab(value)],
                before: locale === 'ru' ? 44 : 35,
                ...options,
            }))
        }

        experience.forEach((company, companyIndex) => {
            const period = total(company.positions.at(-1)?.duration.from, company.positions.at(0)?.duration.to)
            const count = company.positions.length
            const companyTotal = count > 1
                ? `${plural(count, t.positions.one, t.positions.two, t.positions.more)}, ${period?.duration()}`
                : period?.duration() ?? ''
            const logo = logos[companyIndex]

            const logoPx = 10
            const periodText = period ? range(company.positions.at(-1)!.duration.from, company.positions.at(0)!.duration.to) : ''
            const headerHeight = 180
            // У Cascadia Code 7 pt оптический центр строчных букв на 0,75 pt ниже середины строки.
            const logoTop = (headerHeight - logoPx * 15) / 2 + 15
            const mark = logo ? [new ImageRun({
                type: logo.type,
                data: logo.data,
                transformation: { height: logoPx, width: Math.round(logoPx * logo.width / logo.height) },
                floating: {
                    horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: key * 635 },
                    verticalPosition: { relative: VerticalPositionRelativeFrom.PARAGRAPH, offset: logoTop * 635 },
                },
            })] : []
            const number = String(experience.length - companyIndex - 1).padStart(2, '0')
            children.push(divider(), para([
                ...mark, run(number, { color: color.comment }), tab(),
                ...(logo ? [] : [...fieldPrefix('name'), run(company.name, { color: color.text, bold: true }), run('  ')]),
                ...(company.link ? [link(bareUrl(company.link), company.link), run('  ')] : []),
                run(`# ${companyTotal}`, { color: color.comment }), tab(), run(periodText, { color: color.text }),
            ], {
                keepNext: true, lineHeight: headerHeight, indent,
                tabs: [...(logo ? [] : [leftTab(key), leftTab(equals)]), leftTab(value), { type: TabStopType.RIGHT, position: PAGE.width - PADDING }],
            }))

            for (const position of company.positions) {
                if (count > 1) {
                    const { from, to } = position.duration
                    field('[[position]]', [run(`# ${range(from, to)}, ${useExperience(event, from, to).duration()}`, { color: color.comment })], { keepNext: true })
                }
                field('role', [run(position.name, { color: color.text, bold: true })], { keepNext: true })

                const description = blocks(position.description ?? '').flatMap(block => block.items.map(item => [
                    ...(block.kind === 'list' ? [run('• ')] : []),
                    ...inlineRuns(item, block.kind === 'heading' || block.kind === 'quote' ? { bold: true } : {}),
                ]))
                description.forEach((runs, index) => field(index ? '' : 'description', runs, {
                    factor: locale === 'ru' ? 1.35 : 1.26,
                    keepNext: index === description.length - 1 && !!position.skills?.length,
                }))
                if (position.skills?.length) field('stack', [
                    run('[', { color: color.comment }),
                    ...position.skills.flatMap((skill, i) => i ? [run(',', { color: color.comment }), run(` ${skill.name}`)] : [run(skill.name)]),
                    run(']', { color: color.comment }),
                ])
            }
        })

        children.push(verticalPadding())

        const document = new Document({
            creator: config.site.author,
            title: summary.title,
            description: summary.description,
            // имена без пробелов — это имена файлов в word/fonts; в документ оба начертания подключаются одним семейством в fontTable ниже
            fonts: [
                { name: 'CascadiaCode-Regular', data: Buffer.from(regular.data as ArrayBuffer), characterSet: CharacterSet.ANSI },
                { name: 'CascadiaCode-Bold', data: Buffer.from(bold.data as ArrayBuffer), characterSet: CharacterSet.ANSI },
            ],
            styles: {
                default: { document: { run: { font: FONT, size: SIZE.small, color: color.value }, paragraph: { spacing: { before: 0, after: 0, line: LINE } } } },
                paragraphStyles: [{ id: 'Normal', name: 'Normal', run: { font: FONT, size: SIZE.small, color: color.value }, paragraph: { spacing: { before: 0, after: 0, line: LINE } } }],
            },
            sections: [{
                properties: { page: { size: PAGE, margin: { top: 0, bottom: 0, left: 0, right: 0, header: 0, footer: 0, gutter: 0 } } },
                children,
            }],
        })

        setHeader(event, 'Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
        // docx кладёт шрифт в word/fonts, но не включает embedTrueTypeFonts — без флага Word и LibreOffice его игнорируют.
        // fontTable переписываем: одно семейство с обычным и жирным начертанием и моноширинная замена,
        // если программа встроенные шрифты не читает (Pages, Google Docs)
        // LibreOffice распознаёт встроенные шрифты только с GUID в верхнем регистре.
        const [regularKey, boldKey] = document.FontTable.fontOptionsWithKey.map(font => font.fontKey.toUpperCase())
        if (!regularKey || !boldKey) throw new Error('Missing embedded CV fonts')
        return Packer.toBuffer(document, false, [
            { path: 'word/settings.xml', data: SETTINGS_XML },
            { path: 'word/fontTable.xml', data: fontTableXml(regularKey, boldKey) },
        ])
    }

    async function cached(): Promise<Buffer> {
        const locale = getRouterParam(event, 'locale')
        if (!useRuntimeConfig().public.locales.includes(locale ?? '')) throw createError({ status: 400, message: 'Invalid locale' })
        const response = await useNitroApp().localFetch(`/api/public/${locale}/cv.docx`)
        if (!response.ok) throw createError({ status: response.status, message: 'DOCX generation failed' })
        return Buffer.from(await response.arrayBuffer())
    }

    return { build, cached }
}
