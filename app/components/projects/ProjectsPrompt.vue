<script setup lang="ts">
    import { useProjectsStore } from '~/stores/projects'

    const { t } = useI18n()
    const projectsStore = useProjectsStore()

    const field = useTemplateRef<HTMLInputElement>('field')

    const methods = {
        focus(): void {
            // a tag picked by touch must not open the keyboard
            if (!window.matchMedia('(hover: hover)').matches) return
            void nextTick(() => {
                const element = field.value
                element?.focus({ preventScroll: true })
                element?.setSelectionRange(element.value.length, element.value.length)
            })
        },
        keydown(event: KeyboardEvent): void {
            if (event.key === 'Tab' && !event.shiftKey && projectsStore.complete()) event.preventDefault()
            else if (event.key === 'Enter') {
                event.preventDefault()
                projectsStore.run()
            } else if (event.key === 'Escape') projectsStore.type()
        },
    }

    watch(() => projectsStore.state.focus, methods.focus)
</script>

<template>
    <label class="flex min-w-0 cursor-text items-center whitespace-nowrap">
        <CommonMethod path="/projects" class="shrink-0"><span class="text-dimmed">?tag=</span></CommonMethod>
        <input
            ref="field"
            :value="projectsStore.text"
            type="text"
            spellcheck="false"
            autocomplete="off"
            autocapitalize="off"
            enterkeyhint="search"
            :placeholder="t('labels.all')"
            :aria-label="t('labels.filter')"
            class="field-sizing max-w-64 min-w-12 caret-key text-string outline-none placeholder:text-dimmed max-sm:max-w-36"
            @input="projectsStore.type(($event.target as HTMLInputElement).value)"
            @keydown="methods.keydown"
        >
    </label>
</template>
