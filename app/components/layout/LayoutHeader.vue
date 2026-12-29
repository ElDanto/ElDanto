<script setup lang="ts">
    const theme = useColorMode()
    const route = useRoute()
    const { locale, setLocale, t } = useI18n()

    const methods = {
        async theme(): Promise<void> {
            const root = document.documentElement
            const change = (): void => { theme.preference = theme.value === 'dark' ? 'light' : 'dark' }
            if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return change()
            await document.startViewTransition(async () => {
                // together with the theme, so the styles of the page are counted once
                root.classList.add('theme-switching')
                change()
                await nextTick()
            }).finished.catch(() => undefined)
            root.classList.remove('theme-switching')
        },
    }

    const project = computed<boolean>(() => route.path.startsWith(`/${locale.value}/projects/`))
</script>

<template>
    <header class="cut flex items-center gap-2.5 bg-panel p-2.5 pl-5.5 max-sm:pl-4 print:hidden" data-cut="tl">
        <NuxtLink v-if="project" :to="`/${locale}#projects`" class="link mr-2 flex items-center gap-1.5"><NuxtIcon name="mingcute:arrow-left-line" class="size-4"/>{{ t('nav.back') }}</NuxtLink>
        <NuxtLink :to="`/${locale}`" :prefetch="false" class="mr-auto transition-colors hover:text-key"><span class="text-key">eldanto</span>@cv</NuxtLink>
        <NuxtButton square color="neutral" variant="soft" icon="mingcute:arrow-down-line" :to="`/api/public/${locale}/cv.pdf`" external target="_blank" :aria-label="t('labels.download_cv')" :title="t('labels.download_cv')"/>
        <NuxtButton square color="neutral" variant="soft" :aria-label="t('labels.theme')" :title="t('labels.theme')" @click="methods.theme"><NuxtIcon name="mingcute:sun-line" class="size-4.5 not-dark:hidden"/><NuxtIcon name="mingcute:moon-line" class="size-4.5 dark:hidden"/></NuxtButton>
        <NuxtButton square color="neutral" variant="soft" :aria-label="t('labels.switch_locale')" :title="t('labels.switch_locale')" @click="setLocale(locale === 'en' ? 'ru' : 'en')">{{ locale === 'en' ? 'RU' : 'EN' }}</NuxtButton>
    </header>
</template>
