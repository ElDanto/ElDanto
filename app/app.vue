<script setup lang="ts">
    import cyrillic from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-cyrillic-wght-normal.woff2?url'
    import latin from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2?url'

    const { locale } = useI18n()

    useHead(() => ({
        link: (locale.value === 'ru' ? [latin, cyrillic] : [latin]).map(href => ({
            rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' as const, href,
        })),
    }))
</script>

<template>
    <NuxtApp>
        <NuxtLoadingIndicator color="var(--ui-json-key)"/>
        <NuxtLayout>
            <NuxtPage/>
        </NuxtLayout>
    </NuxtApp>
</template>
