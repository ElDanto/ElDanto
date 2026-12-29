<script setup lang="ts">
    import { blur } from '~/lib/blur'

    const props = defineProps<{
        images: GalleryImage[]
        label: string
        id?: string
    }>()
    const index = defineModel<number>('index', { required: true })

    const state = ref<{ open?: boolean, used?: boolean, pushed?: boolean }>({})

    const methods = {
        open(value?: number): void {
            if (value !== undefined) index.value = value
            blur()
            state.value.open = true
            // stays mounted from now on, otherwise closing has nothing to animate
            state.value.used = true
            if (state.value.pushed) return
            history.pushState({ fullscreen: true }, '')
            state.value.pushed = true
        },
        close(): void {
            state.value.open = undefined
            if (!state.value.pushed) return
            history.back()
            state.value.pushed = undefined
        },
        back(): void {
            if (!state.value.open) return
            state.value.open = undefined
            state.value.pushed = undefined
        },
    }

    onMounted(() => window.addEventListener('popstate', methods.back))
    onBeforeUnmount(() => window.removeEventListener('popstate', methods.back))
</script>

<template>
    <div>
        <slot :open="methods.open"/>
        <LazyGallery v-if="state.used" :id="props.id" v-model:index="index" :open="state.open" :images="props.images" :label="props.label" @update:open="(value) => value ? methods.open() : methods.close()"/>
    </div>
</template>
