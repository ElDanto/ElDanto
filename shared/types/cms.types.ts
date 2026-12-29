export type I18nString = string

export interface GalleryImage { src: string, video?: string }

export interface ThemedImage { dark?: string, light?: string }

export interface Education {
    id: string
    level: I18nString
    name: I18nString
    link: string
    faculty: I18nString
    specialization: I18nString
    year: number
}

export interface Skill {
    name: string
    type: string
    color: string
    priority?: number
}

export interface Link {
    id: string
    label: I18nString
    short: I18nString
    to: string
}

export interface Position {
    name: I18nString
    type?: I18nString
    skills: Skill[]
    description: I18nString
    descriptionShort?: I18nString
    duration: {
        from: string
        to?: string
    }
}

export interface Experience {
    id: string
    name: I18nString
    logo: string
    about: I18nString
    link: string
    positions: Position[]
    footer: I18nString
}

export interface Project {
    id: string
    name: I18nString
    thumbnail: string
    logo: string
    description: I18nString
    images: string[]
    bg: string
    accent: string
    about: I18nString
    related: { _ref: string }[]
    links: string[]
    repo: string
    license: string
    tags: string[]
    stack: Skill[]
    priority: number
    copyright: I18nString
}

export interface Summary {
    content: I18nString
    image: string
    languages?: I18nString
    location?: I18nString
    status: I18nString
    name: I18nString
    position: I18nString
    description: I18nString
    legal: I18nString
}

export interface IndexQuery {
    summary: Pick<Summary, 'name' | 'position' | 'description' | 'content' | 'status' | 'location' | 'languages'> & { image: string }
    skills: {
        type: string
        items: Pick<Skill, 'name' | 'color' | 'priority'>[]
    }[]
    links: {
        hh?: Pick<Link, 'label' | 'to'>
        github?: Pick<Link, 'label' | 'to'>
        linkedin?: Pick<Link, 'label' | 'to'>
        telegram?: Pick<Link, 'label' | 'to'>
        email?: Pick<Link, 'label' | 'to'>
    }
    experience: (Omit<Experience, 'positions' | 'name' | 'about' | 'logo' | 'footer'> & {
        name: string
        logo: ThemedImage
        about: string
        positions: (Omit<Position, 'name' | 'description' | 'skills'> & {
        name: string
        description: string
        skills: Pick<Skill, 'name' | 'type' | 'color' | 'priority'>[]
        })[]
        footer: string
    })[]
    allLinks: {
        label: I18nString
        to: string
    }[]
}

export type ProjectsQuery = (
    Pick<Project, 'id' | 'tags' | 'repo' | 'priority' | 'accent'> & {
        name: string
        logo: ThemedImage
        description: string
        images?: GalleryImage[]
        bg?: string
    }
)[]

export interface Tile {
    id: string
    name: string
    description?: string
    tags?: string[]
    bg?: string
    accent?: string
    logo?: ThemedImage
    images?: GalleryImage[]
}

export type Company = IndexQuery['experience'][number]
