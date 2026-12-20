<script setup lang="ts">
    import { useProjectsStore } from '~/stores/projects'

    const projectsStore = useProjectsStore()
</script>

<template>
    <div class="flex min-h-6 basis-full flex-wrap gap-x-4 gap-y-1">
        <button v-for="tag in projectsStore.active" :key="tag" type="button" aria-pressed="true" class="text-string underline underline-offset-4" @click="projectsStore.toggle(tag)">{{ tag }}<span class="ml-1.5 inline-block text-xs text-dimmed">×</span></button>
        <button v-for="item in projectsStore.menu" :key="item.tag" type="button" aria-pressed="false" class="text-key underline-offset-4 hover:underline" @click="projectsStore.toggle(item.tag)">{{ item.tag }}<span class="ml-1.5 inline-block text-xs text-dimmed">{{ projectsStore.pad(item.count) }}</span></button>
        <p v-if="projectsStore.error" role="alert" class="text-number">{{ projectsStore.error }}</p>
    </div>
</template>
