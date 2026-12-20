<script setup lang="ts">
    import type { NuxtError } from '#app'
    import { useCmsStore } from '~/stores/cms'

    const props = defineProps<{ error?: NuxtError }>()

    const { t } = useI18n()
    const route = useRoute()
    const cmsStore = useCmsStore()

    const missing = props.error?.status === 404

    const { data: seo } = await cmsStore.summary()

    useRobotsRule({ noindex: true })

    useSeoMeta({
        titleTemplate: (chunk) => `${seo.value?.title ?? ''}${chunk ? ` — ${chunk}` : ''}`,
        title: `[${props.error?.status}] ${props.error?.message}`,
        description: seo.value?.description,
        ogTitle: `${seo.value?.title ?? ''} — [${props.error?.status}] ${props.error?.message}`,
        ogDescription: seo.value?.description,
    })
</script>

<template>
    <NuxtLayout>
        <div class="cut flex items-center justify-between gap-3 bg-panel p-3.5 pl-5.5 max-sm:p-3 max-sm:pl-4" data-cut="tr">
            <h1 class="text-xl/tight">{{ props.error?.status }}</h1>
            <NuxtButton class="corner-main" @click="clearError({ redirect: '/' })">{{ t('error.home') }}</NuxtButton>
        </div>
        <CommonAnswer :path="route.path" :status="`${props.error?.status} ${missing ? 'Not Found' : 'Error'}`" cut="bl">
            <CommonJson :data="{ error: props.error?.status, message: missing ? t('error.not_found') : t('error.generic') }" data-cut="br"/>
        </CommonAnswer>
    </NuxtLayout>
</template>
