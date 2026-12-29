import { invalidate, key as cmsKey, normalize, request } from './cache'
import { CMS_AUTO_PARAMS, CMS_TIMEOUT_MS } from './const'
import type { CmsAbout, CmsCompany, CmsFooter, CmsLegal, CmsParams, CmsProfile, CmsProject, CmsQueryOptions, CmsQueryResult, CmsReadme, CmsScreenshots, CmsSummary } from './types'

export const useCmsStore = defineStore('cms', () => {
    const clarity = useClarity()
    const context = import.meta.server ? useRequestEvent()?.context : undefined
    const theme = useColorMode()
    const { t, locale } = useI18n()

    // Sections hydrated on visibility can mount after Nuxt finishes initial hydration.
    const initial = new Set(import.meta.client ? Object.keys(useNuxtApp().payload.data).filter(key => key.startsWith('cms:')) : [])

    // While a page warms up, its queries go to the cache in the language of that page and nothing is rendered
    let warming: { locale: string, requests: Promise<unknown>[] } | undefined

    const load = <T>(query: string, params: CmsParams, options?: { cache?: boolean }): Promise<T> =>
        request<T>((query, params) => clarity.fetch(query, params, { signal: AbortSignal.timeout(CMS_TIMEOUT_MS) }), query, params, options)

    function query<T>(groq: string, params?: MaybeRefOrGetter<CmsParams | undefined>, options?: CmsQueryOptions<T>): CmsQueryResult<T> {
        const query = normalize(groq)
        const auto = CMS_AUTO_PARAMS.filter((name) => new RegExp(`\\$${name}\\b`).test(query))
        const variables = computed<CmsParams>(() => ({
            ...(auto.includes('locale') ? { locale: warming?.locale ?? locale.value } : {}),
            ...(auto.includes('theme') ? { theme: theme.value } : {}),
            ...toValue(params),
        }))
        if (warming) {
            warming.requests.push(load(query, variables.value))
            return undefined as unknown as CmsQueryResult<T>
        }
        const id = computed<string>(() => cmsKey(query, variables.value))
        return useAsyncData<T | undefined>(id, async () => {
            const finish = context?.pageTiming?.begin('cms')
            try {
                return await load<T>(query, variables.value, context?.renderingPage ? { cache: false } : options)
            } catch (error) {
                if (context?.renderingPage) context.renderingPage.cmsFailed = true
                throw error
            } finally {
                finish?.()
            }
        }, {
            getCachedData(key, app, context) {
                if (context.cause !== 'initial' || options?.cache === false) return undefined
                if (initial.delete(key) || app.isHydrating) return app.payload.data[key]
                return app.static.data[key]
            },
            ...options,
        } as CmsQueryOptions<T | undefined>) as CmsQueryResult<T>
    }

    const methods = {
        summary: (): CmsQueryResult<CmsSummary> => query<CmsSummary>(groq`*[_type == "summary"][0]{
            "name": name[$locale],
            "position": position[$locale],
            "description": description[$locale],
        }`),
        profile: (): CmsQueryResult<CmsProfile> => query<CmsProfile>(groq`{
            "summary": *[_type == "summary"][0]{
                "name": name[$locale],
                "position": position[$locale],
                "description": description[$locale],
                "content": content[$locale],
                "image": image.asset->url,
                "languages": languages[$locale],
                "location": location[$locale],
                "status": status[$locale],
            },
            "skills": *[_type == "skill"] | order(type asc, name asc) { type, name, color, priority },
            "links": {
                "hh": *[_type == "link" && id == "hh"][0] { "label": label[$locale], to },
                "github": *[_type == "link" && id == "github"][0] { "label": label[$locale], to },
                "linkedin": *[_type == "link" && id == "linkedin"][0] { "label": label[$locale], to },
                "telegram": *[_type == "link" && id == "telegram"][0] { "label": label[$locale], to },
                "email": *[_type == "link" && id == "email"][0] { "label": label[$locale], to },
            },
            "experience": *[_type == "experience"]{
                "name": name[$locale],
                "positions": positions[]{ "type": type[$locale], duration } | order(duration.from desc),
            } | order(positions[0].duration.from desc),
        }`),
        experience: (): CmsQueryResult<CmsCompany[]> => query<CmsCompany[]>(groq`*[_type == "experience"]{
            id, link,
            "name": name[$locale],
            "logo": { "dark": logo.dark.asset->url, "light": logo.light.asset->url },
            "about": about[$locale],
            "positions": positions[]{
                "name": name[$locale],
                "type": type[$locale],
                "description": description[$locale],
                "descriptionShort": descriptionShort[$locale],
                "skills": skills[defined(@->name)]->{ name, type, color, priority } | order(coalesce(priority, 0) desc, name asc),
                duration,
            } | order(duration.from desc),
            "footer": footer[$locale],
        } | order(positions[0].duration.from desc)`),
        projects: (): CmsQueryResult<ProjectsQuery> => query<ProjectsQuery>(groq`*[_type == "project"] {
            id, tags, repo, priority,
            "name": name[$locale],
            "logo": { "dark": logo.dark.asset->url, "light": logo.light.asset->url },
            "description": description[$locale],
            "images": ${galleryProjection},
            "bg": bg.hex,
            "accent": accent.hex,
        } | order(priority desc)`),
        project: (id: MaybeRefOrGetter<string>): CmsQueryResult<CmsProject> => query<CmsProject>(groq`*[_type == "project" && id == $id][0] {
            id, tags, repo,
            "author": *[_type == "summary"][0].name[$locale],
            "name": name[$locale],
            "description": description[$locale],
            "thumbnail": { "dark": thumbnail.dark.asset->url, "light": thumbnail.light.asset->url },
        }`, () => ({ id: toValue(id) })),
        readme: (id: MaybeRefOrGetter<string>): CmsQueryResult<CmsReadme> => query<CmsReadme>(groq`*[_type == "project" && id == $id][0] {
            id, links, tags, repo, license,
            "name": name[$locale],
            "description": description[$locale],
            "thumbnail": { "dark": thumbnail.dark.asset->url, "light": thumbnail.light.asset->url },
            "thumbnailVideo": thumbnailVideo.asset->url,
            "stack": count(stack[defined(@->name)]),
        }`, () => ({ id: toValue(id) })),
        about: (id: MaybeRefOrGetter<string>): CmsQueryResult<CmsAbout> => query<CmsAbout>(groq`*[_type == "project" && id == $id][0] {
            "about": about[$locale],
            "copyright": copyright[$locale],
            "stack": stack[defined(@->name)]->{ name, type, priority } | order(coalesce(priority, 0) desc, name asc),
        }`, () => ({ id: toValue(id) })),
        screenshots: (id: MaybeRefOrGetter<string>): CmsQueryResult<CmsScreenshots> => query<CmsScreenshots>(groq`*[_type == "project" && id == $id][0] {
            "name": name[$locale],
            "images": ${galleryProjection},
        }`, () => ({ id: toValue(id) })),
        legal: (id: MaybeRefOrGetter<string>): CmsQueryResult<CmsLegal> => query<CmsLegal>(groq`*[_type == "legal" && id == $id][0] {
            "author": *[_type == "summary"][0].name[$locale],
            "title": title[$locale],
            "description": description[$locale],
            "content": content[$locale],
        }`, () => ({ id: toValue(id) })),
        footer: (): CmsQueryResult<CmsFooter> => query<CmsFooter>(groq`{
            "legal": *[_type == "summary"][0].legal[$locale],
            "links": *[_type == "link"] { id, "label": short[$locale], to },
        }`),
        invalidate,
        // Asks for the data of a page before it opens: ask() calls the same methods as the blocks of that page
        async warm(locale: string, ask: () => void): Promise<void> {
            const requests: Promise<unknown>[] = []
            warming = { locale, requests }
            try { ask() } finally { warming = undefined }
            await Promise.allSettled(requests)
        },

        length(total: number): string {
            const years = Math.floor(total / 12)
            const months = total % 12
            return [
                years > 0 && plural(years, t('years.one'), t('years.two'), t('years.more')),
                (months > 0 || !years) && plural(months, t('months.one'), t('months.two'), t('months.more')),
            ].filter(Boolean).join(' ')
        },
        span(from: string | Date, to?: string | Date): { duration: () => string, range: () => string, period: () => string, short: () => string } {
            const start = new Date(from)
            const end = to ? new Date(to) : new Date()
            const total = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth())
            const duration = (): string => methods.length(total)
            const range = (): string => {
                const formatter = new Intl.DateTimeFormat(locale.value, { month: 'long' })
                return `${formatter.format(start)} ${start.getFullYear()} — ${to ? `${formatter.format(end)} ${end.getFullYear()}` : t('present')}`
            }
            const month = (date: Date): string => `${String(date.getMonth() + 1).padStart(2, '0')}.${date.getFullYear()}`
            return { duration, range, period: () => `${range()} / ${duration()}`, short: () => `${month(start)} – ${to ? month(end) : t('now')}` }
        },
        fetch(profile?: CmsProfile): { user?: string, role?: string, uptime?: string, deployed?: { company: string, type?: string, since: string } } {
            const experience = profile?.experience
            const from = experience?.at(-1)?.positions.at(-1)?.duration.from
            const company = experience?.find((item) => item.positions.some((position) => !position.duration.to))
            const position = company?.positions.find((item) => !item.duration.to)
            return {
                user: profile?.summary?.name,
                role: profile?.summary?.position,
                uptime: from ? methods.span(from, experience?.at(0)?.positions.at(0)?.duration.to).duration() : undefined,
                deployed: company && position ? {
                    company: company.name,
                    type: position.type,
                    since: methods.span(position.duration.from).range().split(' — ')[0]!,
                } : undefined,
            }
        },
        notes(text?: string): string[] {
            return (text ?? '').split('\n').map((line) => line.trim()).filter((line) => /[\p{L}\p{N}]/u.test(line.replace(/<[^>]*>/g, '')))
        },
    }

    return { ...methods }
})
