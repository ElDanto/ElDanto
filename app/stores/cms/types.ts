import type { AsyncData, AsyncDataOptions, NuxtError } from '#app'

export type CmsParams = Record<string, unknown>

export type CmsFetcher = <T>(query: string, params: CmsParams) => Promise<T>

export interface CmsCacheEntry {
    value: unknown
    fresh: number
    stale: number
}

export type CmsQueryOptions<T> = Omit<AsyncDataOptions<T>, 'watch'> & {
    cache?: boolean
}

export type CmsQueryResult<T> = AsyncData<T | undefined, NuxtError | undefined> & Promise<AsyncData<T | undefined, NuxtError | undefined>>

export interface CmsSummary { name?: string, position?: string, description?: string }

export type CmsProfile = Pick<IndexQuery, 'links'> & {
    summary?: IndexQuery['summary']
    skills: Skill[]
    experience: { name: string, positions: { type?: string, duration: { from: string, to?: string } }[] }[]
}

export type CmsCompany = IndexQuery['experience'][number]

export interface CmsFooter { legal?: string, links: { id: string, label: string, to: string }[] }

export type CmsProject = Pick<Project, 'id' | 'tags' | 'repo'> & {
    author?: string
    name: string
    description?: string
    thumbnail?: ThemedImage
}

export type CmsReadme = Pick<Project, 'id' | 'links' | 'tags' | 'repo' | 'license'> & {
    name: string
    description?: string
    thumbnail?: ThemedImage
    thumbnailVideo?: string
    stack?: number
}

export interface CmsAbout { about?: string, copyright?: string, stack?: Pick<Skill, 'name' | 'type'>[] }

export interface CmsScreenshots { name: string, images?: GalleryImage[] }

export interface CmsLegal { author?: string, title: string, description?: string, content?: string }
