<script setup lang="ts">
    import { lines, type JsonObject, type JsonPart } from '~/lib/json'

    const props = defineProps<{
        data: JsonObject
        label?: string
    }>()

    const colors: Record<JsonPart['type'], string> = {
        mark: 'text-dimmed',
        key: 'text-key',
        string: 'text-string',
        number: 'text-number',
        prose: '',
        link: 'link text-string',
    }
</script>

<template>
    <div class="cut json bg-panel py-3.25 pr-4.5" :role="props.label && 'group'" :aria-label="props.label">
        <div v-for="(line, index) in lines(props.data)" :key="index" class="json-line" :style="{ '--level': line.level }">
            <template v-for="(part, item) in line.parts" :key="item">
                <a v-if="part.to" :href="part.to" :target="part.to.startsWith('http') ? '_blank' : undefined" :class="colors[part.type]">{{ part.text }}</a>
                <span v-else :class="colors[part.type]">{{ part.text }}</span>
            </template>
            <slot v-if="line.key" :name="line.key"/>
        </div>
    </div>
</template>
