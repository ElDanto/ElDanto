<script setup lang="ts">
    const props = defineProps<{ seed: string }>()

    // Mirror three columns into a stable 5×5 identicon.
    function pixels(seed: string): string {
        let hash = 2166136261
        for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
        let path = 'M2 2h1v1h-1Z'
        for (let i = 0; i < 25; i++) {
            const x = i % 5
            const y = Math.floor(i / 5)
            if (hash & (1 << (y * 3 + Math.min(x, 4 - x)))) path += `M${x} ${y}h1v1h-1Z`
        }
        return path
    }
</script>

<template>
    <svg viewBox="-1 -1 7 7" aria-hidden="true" class="size-8 shrink-0 bg-primary/10 text-primary" shape-rendering="crispEdges">
        <path :d="pixels(props.seed)" fill="currentColor"/>
    </svg>
</template>
