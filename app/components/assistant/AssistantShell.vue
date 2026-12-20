<script setup lang="ts">
    const props = defineProps<{
        loading?: boolean
        status?: string
        path: string
        method?: 'GET' | 'POST'
        code?: string
    }>()
</script>

<template>
    <div v-if="props.loading" class="flex min-h-6 items-center text-dimmed" role="status">
        <NuxtChatShimmer v-if="props.status" :text="props.status"/>
    </div>
    <CommonAnswer v-else :path="props.path" :method="props.method" :status="props.code" cut="tl" class="w-full animate-rise">
        <slot/>
    </CommonAnswer>
</template>
