<script setup lang="ts">
    import type { JsonObject } from '~/lib/json'
    import { corner } from '~/lib/cuts'
    import { plain } from '~/lib/markdown'
    import { useCmsStore } from '~/stores/cms'

    const props = defineProps<{
        company: Company
        index: number
    }>()

    const { t } = useI18n()
    const route = useRoute()
    const cmsStore = useCmsStore()

    const id = `experience-${props.index}`

    const state = ref<{ open?: boolean }>({ open: props.index === 0 || undefined })

    const methods = {
        prose(text?: string): { $prose: string } | undefined {
            const value = plain(text).replace(/\s+/g, ' ').trim()
            return value ? { $prose: value } : undefined
        },
        position(position: Company['positions'][number]): JsonObject {
            const { title, type } = job(position.name)
            const list = tasks(position.description).map(methods.prose)
            return {
                position: title,
                type,
                period: cmsStore.span(position.duration.from, position.duration.to).period(),
                tasks: list.length ? list : undefined,
                stack: position.skills?.length ? position.skills.map((skill) => skill.name) : undefined,
            }
        },
        reveal(hash: string): void {
            if (hash === `#${id}`) state.value.open = true
        },
    }

    const current = computed<ReturnType<typeof job>>(() => job(props.company.positions.at(0)?.name))
    const details = computed<boolean>(() => !!props.company.about || !!props.company.footer || props.company.positions.length > 1 || props.company.positions.some((position) => !!position.description || !!position.skills?.length))
    const answer = computed<JsonObject>(() => ({
        company: props.company.name,
        about: methods.prose(props.company.about),
        link: props.company.link ? { $link: bare(props.company.link), to: props.company.link } : undefined,
        ...props.company.positions.length > 1 ? { positions: props.company.positions.map(methods.position) } : methods.position(props.company.positions[0]!),
        note: methods.prose(props.company.footer),
    }))

    watch(() => route.hash, methods.reveal)
    onMounted(() => methods.reveal(route.hash))
</script>

<template>
    <CommonRow
        v-model:open="state.open"
        :name="id"
        :title="props.company.name"
        :text="current.title"
        :tag="current.type"
        :detail="cmsStore.span(props.company.positions.at(-1)!.duration.from, props.company.positions.at(0)?.duration.to).short()"
        :expandable="details"
        :cut="corner(props.index ? props.index + 1 : 0)"
    >
        <CommonJson :data="answer" :label="`${props.company.name}: ${t('labels.details')}`" :data-cut="corner(props.index + 1)"/>
    </CommonRow>
</template>
