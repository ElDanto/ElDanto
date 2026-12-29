<script setup lang="ts">
    import type { JsonObject } from '~/lib/json'
    import { useCmsStore } from '~/stores/cms'
    import { useSkillsStore } from '~/stores/skills'

    const { t } = useI18n()
    const config = useRuntimeConfig().public
    const cmsStore = useCmsStore()
    const skillsStore = useSkillsStore()

    const { data } = await cmsStore.profile()

    const info = computed<ReturnType<typeof cmsStore.fetch>>(() => cmsStore.fetch(data.value))
    const groups = computed<ReturnType<typeof stack>>(() => stack(data.value?.skills))

    const health = computed<JsonObject>(() => {
        const links = Object.entries(data.value?.links ?? {}).filter(([, link]) => !!link?.to)
        return {
            position: info.value.role,
            status: data.value?.summary?.status,
            location: data.value?.summary?.location,
            languages: data.value?.summary?.languages,
            uptime: info.value.uptime,
            runtime: groups.value.find((group) => group.type === 'languages')?.items,
            deps: stackSize(groups.value) || undefined,
            deployed: info.value.deployed && { ...info.value.deployed },
            links: links.length ? links.map(([id, link]) => ({ $link: id, to: link.to })) : undefined,
        }
    })

    // The name is already on the page, so a heading at the start of the text is skipped
    const bio = computed<string | undefined>(() => {
        const content = data.value?.summary?.content?.replace(/^\s*# +[^\n]+/, '').trim()
        return content?.length ? content : data.value?.summary?.description
    })
</script>

<template>
    <section v-if="data?.summary" id="profile" class="grid grid-cols-1 gap-2.5 max-sm:gap-2">
        <div class="cut flex items-center justify-between gap-3 bg-panel p-3.5 pl-5.5 max-sm:p-3 max-sm:pl-4" data-cut="tr">
            <h1 class="text-xl/tight">{{ info.user ?? config.schema.person.fullname }}</h1>
            <CommonContact :label="t('labels.contact_me')"/>
        </div>
        <div class="grid gap-2.5 max-sm:gap-2" :class="data.summary.image && 'split:grid-cols-hero'">
            <div v-if="data.summary.image" class="cut cut-photo relative bg-panel max-split:aspect-square split:min-h-80" data-cut="tl" data-fixed="tl">
                <NuxtImg :src="data.summary.image" :alt="info.user ?? config.schema.person.fullname" width="660" height="820" fit="cover" densities="1x" format="webp" quality="82" :preload="{ fetchPriority: 'high' }" fetchpriority="high" class="absolute inset-0 size-full object-cover object-top"/>
            </div>
            <CommonAnswer path="/health" cut="br">
                <CommonJson :data="health" :label="t('sections.summary')" data-cut="tl">
                    <template #deps>&nbsp;<button type="button" class="corner inline-block bg-chip px-3 indent-0 hover:text-key print:hidden" aria-controls="skills-details" @click="skillsStore.reveal">+ {{ t('labels.stack').toLowerCase() }}</button></template>
                </CommonJson>
            </CommonAnswer>
        </div>
        <section v-if="bio" aria-labelledby="summary-title" class="cut bg-panel px-5.5 py-3.5 max-sm:px-4" data-cut="tr">
            <h2 id="summary-title" class="mb-1.5">{{ t('sections.summary') }}</h2>
            <MDC :value="bio" class="md"/>
        </section>
    </section>
</template>
