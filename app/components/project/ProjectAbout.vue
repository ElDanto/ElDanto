<script setup lang="ts">
    import { useCmsStore } from '~/stores/cms'

    const props = defineProps<{
        id: string
    }>()
    const cmsStore = useCmsStore()

    const { data } = await cmsStore.about(() => props.id)
</script>

<template>
    <LayoutSection v-if="data?.about" name="about" :title="`\0d~/projects/${props.id} \0p$ \0ocat \0sabout.md`" :contact="false">
        <article class="flex min-w-0 flex-col gap-4 bg-default p-8 max-sm:p-4">
            <MDC :value="data.about" class="md overflow-x-auto text-sm/5.5"/>
            <p v-if="data.copyright" class="text-sm text-comment"># {{ data.copyright }}</p>
        </article>
    </LayoutSection>
</template>
