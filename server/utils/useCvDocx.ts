import { groq } from '@crumbleerp/clarity'
import { renderAsync } from '@resvg/resvg-js'
import {
    AlignmentType, BorderStyle, CharacterSet, Document, ExternalHyperlink, ImageRun, Packer, Paragraph, Table, TableCell,
    TableLayoutType, TableRow, TextRun, UnderlineType, VerticalAlign, WidthType, type IBorderOptions, type ParagraphChild, type TableVerticalAlign,
} from 'docx'
import MarkdownIt from 'markdown-it'
import type { H3Event } from 'h3'
import locales from '~~/i18n/locales'

/**
 * CV в .docx на одну страницу: белый лист, имя, роль, контакты и фото над изумрудной линией, текст о себе, навыки
 * и опыт с короткими описаниями (descriptionShort). Каждый блок — плоская таблица без вложенных:
 * так Word, LibreOffice, Pages и Google Docs раскладывают одинаково.
 */

interface CvData {
    summary?: { name?: string, position?: string, description: string, content: string, image: string, status: string, languages?: string, location?: string }
    skills: { type: string, name: string, priority?: number }[]
    experience: {
        name: string
        positions: { name: string, type?: string, description?: string, duration: { from: string, to?: string }, skills?: { type: string, name: string, priority?: number }[] }[]
    }[]
    links: Record<string, { label: string, to: string } | null>
}

const ACCENT = useRuntimeConfig().public.theme.accent.replace('#', '').toUpperCase()

const color = { text: '17171A', dimmed: '5C5C65', border: 'C4C4CB' }
const FONT = 'CV Mono'

// A4; всё в twip (1/20 pt)
const PAGE = { width: 11906, height: 16838, margin: 620 }
const CONTENT = PAGE.width - PAGE.margin * 2
const SIZE = { small: 16, body: 17, company: 19, section: 24, name: 44 } // полупункты

const md = new MarkdownIt()

const SETTINGS_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
    + '<w:embedTrueTypeFonts/><w:displayBackgroundShape/><w:evenAndOddHeaders w:val="false"/>'
    + '<w:compat><w:compatSetting w:val="15" w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word"/></w:compat>'
    + '</w:settings>'

// --- примитивы ---

interface RunStyle { color?: string, bold?: boolean, italics?: boolean, size?: number }
const run = (text: string, style: RunStyle = {}) => new TextRun({
    text, font: FONT, size: style.size ?? SIZE.body, color: style.color ?? color.text, bold: style.bold, italics: style.italics,
})
const strong = (text: string, size = SIZE.body, tint = color.text) => run(text, { bold: true, size, color: tint })
const link = (text: string, href: string, style: RunStyle = {}) => new ExternalHyperlink({ link: href, children: [new TextRun({
    text, font: FONT, size: style.size ?? SIZE.body, color: style.color ?? color.text, bold: style.bold,
    underline: { type: UnderlineType.SINGLE, color: style.color ?? color.text },
})] })

interface ParaOptions { before?: number, after?: number, line?: number, align?: (typeof AlignmentType)[keyof typeof AlignmentType], keepNext?: boolean }
const para = (children: ParagraphChild[], options: ParaOptions = {}) => new Paragraph({
    children, alignment: options.align, keepNext: options.keepNext,
    spacing: { before: options.before ?? 0, after: options.after ?? 0, line: options.line ?? 240 },
})

const none: IBorderOptions = { style: BorderStyle.NONE, size: 0, color: 'auto' }
const rule: IBorderOptions = { style: BorderStyle.SINGLE, size: 4, color: color.border }

const bar: IBorderOptions = { style: BorderStyle.SINGLE, size: 24, color: ACCENT }

interface CellOptions { children: Paragraph[], underline?: boolean, align?: TableVerticalAlign, margins?: { top?: number, bottom?: number, left?: number, right?: number } }
const table = (columns: number[], rows: CellOptions[][], ruled = false) => new Table({
    width: { size: columns.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    columnWidths: columns,
    layout: TableLayoutType.FIXED,
    borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none },
    rows: rows.map(cells => new TableRow({ cantSplit: true, children: cells.map((cell, index) => new TableCell({
        width: { size: columns[index]!, type: WidthType.DXA },
        borders: { top: ruled ? rule : none, bottom: cell.underline ? bar : none, left: none, right: none },
        margins: { top: 0, bottom: 0, left: 0, right: 0, ...cell.margins },
        verticalAlign: cell.align ?? VerticalAlign.TOP,
        children: cell.children,
    })) })),
})

// Если встроенный шрифт не подхватился, редактор подбирает замену по altName, family и pitch
const fontTableXml = (keys: string[]) => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<w:fonts xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
    + `<w:font w:name="${FONT}"><w:altName w:val="Courier New"/><w:charset w:val="00"/><w:family w:val="modern"/><w:pitch w:val="fixed"/>`
    + `<w:embedRegular r:id="rId1" w:fontKey="{${keys[0]}}"/><w:embedBold r:id="rId2" w:fontKey="{${keys[1]}}"/></w:font>`
    + '</w:fonts>'

// --- markdown → runs/абзацы (жирный, курсив, ссылки, код) ---

const inlineRuns = (source: string, base: RunStyle = {}): ParagraphChild[] => {
    const out: ParagraphChild[] = []
    let bold = 0, italics = 0, href: string | null = null
    for (const token of md.parseInline(source, {})[0]?.children ?? []) {
        const style = { ...base, bold: base.bold === true || bold > 0 || undefined, italics: italics > 0 || undefined }
        if (token.type === 'strong_open') bold++
        else if (token.type === 'strong_close') bold--
        else if (token.type === 'em_open') italics++
        else if (token.type === 'em_close') italics--
        else if (token.type === 'link_open') href = token.attrGet('href')
        else if (token.type === 'link_close') href = null
        else if (token.type === 'softbreak' || token.type === 'hardbreak') out.push(run(' ', style))
        else if (token.type === 'text' || token.type === 'code_inline') out.push(href ? link(token.content, href, style) : run(token.content, style))
    }
    return out
}

/** Абзацы и пункты списков верхнего уровня; у пунктов — тире */
const paragraphs = (source: string): Paragraph[] => {
    const out: Paragraph[] = []
    let depth = 0
    for (const token of md.parse(source.replace(/^::.*$/gm, ''), {})) {
        if (/_list_open$/.test(token.type)) depth++
        else if (/_list_close$/.test(token.type)) depth--
        else if (token.type === 'inline') out.push(para([...(depth ? [run('– ')] : []), ...inlineRuns(token.content)], { before: 30 }))
    }
    return out
}

// --- картинки ---

/** Фото в PNG нужного соотношения со срезанным левым верхним углом, как на сайте */
const toPhoto = async (src: string, size: number) => {
    const { buffer, type } = await fetchImage(src)
    const side = size * 4
    const cut = side * .17
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}"><clipPath id="cut"><path d="M${cut} 0H${side}V${side}H0V${cut}Z"/></clipPath>`
        + `<image width="${side}" height="${side}" preserveAspectRatio="xMidYMid slice" clip-path="url(#cut)" href="data:${type};base64,${buffer.toString('base64')}"/></svg>`
    return (await renderAsync(svg, { background: 'rgba(0,0,0,0)' })).asPng()
}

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
            "name": name[$locale],
            "position": position[$locale],
            "description": description[$locale],
            "content": content[$locale],
            "image": image.asset->url,
            "status": status[$locale],
            "languages": languages[$locale],
            "location": location[$locale],
        },
        "skills": *[_type == "skill"] | order(type asc, name asc) { type, name, priority },
        "experience": *[_type == "experience"]{
            "name": name[$locale],
            "positions": positions[]{
                "name": name[$locale],
                "type": type[$locale],
                "description": descriptionShort[$locale],
                "skills": skills[defined(@->name)]->{ type, name, priority },
                duration,
            } | order(duration.from desc),
        } | order(positions[0].duration.from desc),
        "links": {
            "hh": *[_type == "link" && id == "hh"][0] { "label": label[$locale], to },
            "github": *[_type == "link" && id == "github"][0] { "label": label[$locale], to },
            "linkedin": *[_type == "link" && id == "linkedin"][0] { "label": label[$locale], to },
            "telegram": *[_type == "link" && id == "telegram"][0] { "label": label[$locale], to },
            "email": *[_type == "link" && id == "email"][0] { "label": label[$locale], to },
        },
    }`, { locale })

        const summary = data.summary
        if (!summary) throw createError({ status: 503, message: 'The CMS has no summary' })
        const experience = data.experience ?? []
        const total = (from?: string, to?: string) => from ? useExperience(event, from, to) : null
        const month = (value: string) => `${String(new Date(value).getMonth() + 1).padStart(2, '0')}.${new Date(value).getFullYear()}`
        const range = (from: string, to?: string) => `${month(from)} – ${to ? month(to) : t.now}`

        const groups = stack(data.skills ?? [])
        const uptime = total(experience.at(-1)?.positions?.at(-1)?.duration?.from, experience.at(0)?.positions?.at(0)?.duration?.to)?.duration() ?? ''

        const photoPx = 112
        const [photo, fontFiles] = await Promise.all([
            summary.image ? toPhoto(summary.image, photoPx).catch(() => null) : null,
            fonts.load(),
        ])

        const children: (Paragraph | Table)[] = []
        const gap = (size: number) => new Paragraph({ children: [], run: { size: 2 }, spacing: { before: 0, after: size, line: 20 } })

        // шапка: имя и контакты слева, фото справа
        const photoWidth = photo ? photoPx * 15 + 200 : 0
        const place = [summary.location, summary.languages].filter(Boolean).join(' / ')
        const contacts = [
            ...(config.site.url ? [{ label: t.profile.web, to: config.site.url }] : []),
            ...Object.values(data.links ?? {}).filter((item): item is { label: string, to: string } => !!item?.to),
        ]
        children.push(table([CONTENT - photoWidth, ...(photo ? [photoWidth] : [])], [[
            { underline: true, align: VerticalAlign.CENTER, margins: { bottom: 200, right: 200 }, children: [
                para([strong(summary.name?.length ? summary.name : config.schema.person.fullname, SIZE.name)]),
                para([run(summary.position ?? '', { color: ACCENT, size: 21 })], { before: 40 }),
                ...(summary.status ? [para([run(summary.status, { color: color.dimmed })], { before: 30 })] : []),
                ...(place ? [para([run(place, { color: color.dimmed })], { before: 30 })] : []),
                para(contacts.flatMap((item, index) => [...(index ? [run('  ')] : []), link(bare(item.to), item.to)]), { before: 120, line: 280 }),
            ] },
            ...(photo ? [{ underline: true, align: VerticalAlign.CENTER, margins: { bottom: 200 }, children: [
                para([new ImageRun({ type: 'png', data: photo, transformation: { width: photoPx, height: photoPx } })], { align: AlignmentType.RIGHT }),
            ] }] : []),
        ]]))
        children.push(gap(140))
        if (summary.description) children.push(para(inlineRuns(summary.description, { size: 18 }), { after: 160, line: 280 }))

        const columns = [2500, CONTENT - 2500]
        const cell = { top: 70, bottom: 70 }

        if (groups.length) {
            children.push(para([strong(t.sections.skills, SIZE.section)], { after: 60, keepNext: true }))
            children.push(table(columns, groups.map(group => [
                { margins: cell, children: [para([run(t.skills[group.type as keyof typeof t.skills] ?? group.type, { color: color.dimmed })])] },
                { margins: cell, children: [para([run(group.items.join(', '))])] },
            ]), true))
            children.push(gap(160))
        }

        if (experience.length) {
            children.push(para([strong(t.nav.experience, SIZE.section), ...(uptime ? [run(`   ${uptime}`, { color: color.dimmed })] : [])], { after: 60, keepNext: true }))
            children.push(table(columns, experience.map((company) => {
                const single = company.positions.length === 1
                const from = company.positions.at(-1)!.duration.from
                const to = company.positions.at(0)!.duration.to
                return [
                    { margins: { top: 90, bottom: 110, right: 200 }, children: [
                        para([run(range(from, to), { color: color.dimmed, size: SIZE.small })]),
                        para([run(total(from, to)!.duration(), { color: color.dimmed, size: SIZE.small })]),
                    ] },
                    { margins: { top: 90, bottom: 110 }, children: [
                        para([strong(company.name, SIZE.company)], {}),
                        ...company.positions.flatMap(position => [
                            para([
                                run([position.name, position.type].filter(Boolean).join(', '), { color: ACCENT }),
                                ...(single ? [] : [run(`   ${range(position.duration.from, position.duration.to)}`, { color: color.dimmed, size: SIZE.small })]),
                            ], { before: 30 }),
                            ...paragraphs(position.description ?? ''),
                            ...(position.skills?.length ? [para([run(stackLine(position.skills).join(', '), { color: color.dimmed, size: SIZE.small })], { before: 30 })] : []),
                        ]),
                    ] },
                ]
            }), true))
        }
        // таблица не может быть последней в документе
        children.push(gap(0))

        const document = new Document({
            creator: config.site.author,
            title: person(summary),
            description: summary.description,
            // имена без пробелов — это имена файлов в word/fonts; семейства собираются в fontTable ниже
            fonts: ['CVMono-Regular', 'CVMono-Bold'].map((name, index) => ({
                name, data: fontFiles[index]!.data, characterSet: CharacterSet.ANSI,
            })),
            styles: { default: { document: { run: { font: FONT, size: SIZE.body, color: color.text } } } },
            sections: [{
                properties: { page: { size: { width: PAGE.width, height: PAGE.height }, margin: { top: PAGE.margin, bottom: PAGE.margin, left: PAGE.margin, right: PAGE.margin } } },
                children,
            }],
        })

        setHeader(event, 'Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
        // docx кладёт шрифт в word/fonts, но не включает embedTrueTypeFonts — без флага Word и LibreOffice его игнорируют
        const keys = (document as any).FontTable.fontOptionsWithKey.map((font: { fontKey: string }) => font.fontKey)
        return Packer.toBuffer(document, false, [
            { path: 'word/settings.xml', data: SETTINGS_XML },
            { path: 'word/fontTable.xml', data: fontTableXml(keys) },
        ])
    }

    /** Готовый файл из кэша: PDF и PNG делаются из него же */
    async function cached(): Promise<Buffer> {
        const locale = getRouterParam(event, 'locale')
        if (!locale || !(locale in locales)) throw createError({ status: 400, message: 'Invalid locale' })
        const response = await useNitroApp().localFetch(`/api/public/${locale}/cv.docx`)
        if (!response.ok) throw createError({ status: response.status, message: 'DOCX generation failed' })
        return Buffer.from(await response.arrayBuffer())
    }

    return { build, cached }
}
