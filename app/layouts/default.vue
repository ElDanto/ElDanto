<script setup lang="ts">
    import { cuts } from '~/lib/cuts'
    import { useAssistantStore } from '~/stores/assistant'

    const assistantStore = useAssistantStore()

    const page = useTemplateRef<HTMLElement>('page')

    onMounted(() => {
        const element = page.value
        if (!element) return
        let frame = 0
        const update = (): void => {
            cancelAnimationFrame(frame)
            frame = requestAnimationFrame(() => cuts(element))
        }
        const observer = new MutationObserver(update)
        observer.observe(element, { subtree: true, childList: true, attributeFilter: ['inert'] })
        window.addEventListener('resize', update)
        update()
        onBeforeUnmount(() => {
            cancelAnimationFrame(frame)
            observer.disconnect()
            window.removeEventListener('resize', update)
        })
    })
</script>

<template>
    <LayoutSeo/>
    <template v-if="assistantStore.enabled">
        <LazyAssistant v-if="assistantStore.open"/>
        <AssistantButton/>
    </template>
    <div ref="page" class="mx-auto grid max-w-page grid-cols-1 gap-2.5 px-5 py-5.5 max-sm:gap-2 max-sm:p-3">
        <LayoutHeader/>
        <main class="grid min-w-0 grid-cols-1 gap-2.5 max-sm:gap-2">
            <slot/>
        </main>
        <LayoutFooter/>
    </div>
</template>
