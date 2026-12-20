<script setup lang="ts">
    const props = defineProps<{
        name: string
        title?: string
        path?: string
        cut?: string
    }>()
</script>

<template>
    <section :id="props.name" :aria-labelledby="props.title && `${props.name}-title`" class="grid gap-2.5 max-sm:gap-2">
        <header v-if="props.title" class="cut flex flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-panel px-5.5 py-3.25 max-sm:px-4 max-sm:py-3" :data-cut="props.cut">
            <h2 :id="`${props.name}-title`" class="text-lg">{{ props.title }}</h2>
            <slot name="detail"><CommonMethod v-if="props.path" :path="props.path"/></slot>
        </header>
        <slot/>
    </section>
</template>
