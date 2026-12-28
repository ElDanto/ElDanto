import { defineField, defineType } from '@crumbleerp/clarity'
import { defineI18nField } from './utils/defineI18nField.ts'
import { defineThemeField } from './utils/defineThemeField.ts'

export default defineType({
    name: 'project',
    title: 'Project',
    type: 'document',
    fields: [
        defineField({
            name: 'id',
            title: 'ID',
            type: 'string'
        }),
        defineI18nField({
            name: 'name',
            title: 'Project name',
            type: 'string'
        }),
        defineThemeField({
            name: 'thumbnail',
            title: 'Thumbnail',
            type: 'image'
        }),
        defineField({
            name: 'thumbnailVideo',
            title: 'Cover video (uses thumbnail as poster)',
            type: 'file'
        }),
        defineThemeField({
            name: 'logo',
            title: 'Project logo',
            type: 'image'
        }),
        defineI18nField({
            name: 'description',
            title: 'Small project description',
            type: 'markdown'
        }),
        defineField({
            name: 'images',
            title: 'Screenshots / images',
            type: 'array',
            of: [{ type: 'image' }]
        }),
        defineField({
            name: 'gallery',
            title: 'Media gallery',
            description: 'When populated, replaces the screenshots above.',
            type: 'array',
            of: [{
                name: 'media',
                type: 'object',
                fields: [
                    defineField({ name: 'poster', title: 'Image or video poster', type: 'image', validation: [{ type: 'required' }] }),
                    defineField({ name: 'video', title: 'Video (optional)', type: 'file' })
                ]
            }]
        }),
        defineField({
            name: 'bg',
            title: 'Background color for images carousel',
            type: 'color'
        }),
        defineField({
            name: 'accent',
            title: 'Accent color in grid',
            type: 'color'
        }),
        defineI18nField({
            name: 'about',
            title: 'About project',
            type: 'markdown'
        }),
        defineField({
            name: 'related',
            title: 'Related projects',
            type: 'array',
            of: [{ type: 'reference', to: [{ type: 'project' }] }]
        }),
        defineField({
            name: 'links',
            title: 'Project links',
            type: 'array',
            of: [{ type: 'string' }]
        }),
        defineField({
            name: 'repo',
            title: 'Github repo (ex: xlsft/photon)',
            type: 'string'
        }),
        defineField({
            name: 'license',
            title: 'License (ex: MIT)',
            type: 'string'
        }),
        defineField({
            name: 'tags',
            title: 'Project tags (oss, featured, etc.)',
            type: 'array',
            of: [{ type: 'string' }]
        }),
        defineField({
            name: 'stack',
            title: 'Stack used',
            type: 'array',
            of: [{ type: 'reference', to: [{ type: 'skill' }] }]
        }),
        defineField({
            name: 'priority',
            title: 'Priority',
            type: 'number'
        }),
        defineI18nField({
            name: 'copyright',
            title: 'Project copyright (logo, name etc.)',
            type: 'text'
        })
    ]
})
