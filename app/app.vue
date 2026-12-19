<script setup lang="ts">
    import cyrillic from '@fontsource-variable/cascadia-code/files/cascadia-code-cyrillic-wght-normal.woff2?url'
    import latin from '@fontsource-variable/cascadia-code/files/cascadia-code-latin-wght-normal.woff2?url'

    const { locale } = useI18n()

    useHead(() => ({
        link: (locale.value === 'ru' ? [latin, cyrillic] : [latin]).map(href => ({
            rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' as const, href,
        })),
    }))
</script>

<template>
    <NuxtApp>
        <NuxtLoadingIndicator color="#2B7FFF"/>
        <NuxtLayout>
            <NuxtPage/>
        </NuxtLayout>
    </NuxtApp>
</template>
