<script setup lang="ts">
    import { useCmsStore } from '~/stores/cms'

    const theme = useColorMode()
    const config = useRuntimeConfig().public
    const route = useRoute()
    const { locales } = useI18n()
    const cmsStore = useCmsStore()

    const { data } = await cmsStore.summary()

    useSeoMeta({
        titleTemplate: chunk => [person(data.value), chunk].filter(Boolean).join(' — '),
        themeColor: () => config.theme.background[theme.value as 'dark' | 'light'],
    })

    useHead(() => {
        const path = route.path.replace(/^\/(ru|en)(?=\/|$)/, '')
        return {
            link: [...locales.value, { code: 'ru', language: 'x-default' }].map(({ code, language }) => ({
                rel: 'alternate',
                hreflang: language,
                href: `${config.site.url}/${code}${path}`,
            })),
        }
    })
</script>

<template>
    <slot/>
</template>
