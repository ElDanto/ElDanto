<script setup lang="ts">
    const props = defineProps<{
        name: string
        title: string
        text?: string
        tag?: string
        detail?: string
        heading?: 'h2' | 'h3'
        expandable?: boolean
        cut?: string
    }>()
    const open = defineModel<boolean | undefined>('open')

    function toggle(): void {
        open.value = open.value ? undefined : true
    }
</script>

<template>
    <div :id="props.name" class="min-w-0 scroll-mt-5 print:break-inside-avoid">
        <component :is="props.heading ?? 'h3'" class="font-normal">
            <component
                :is="props.expandable ? 'button' : 'span'"
                :type="props.expandable ? 'button' : undefined"
                :aria-expanded="props.expandable ? !!open : undefined"
                :aria-controls="props.expandable ? `${props.name}-details` : undefined"
                :data-cut="props.cut"
                class="cut cut-row group/row grid w-full grid-cols-row items-center gap-x-3 bg-panel px-4.5 py-2.5 text-left aria-expanded:bg-accent aria-expanded:text-white max-sm:grid-cols-row-sm max-sm:gap-x-2.5 max-sm:gap-y-0.5 max-sm:px-4"
                :class="props.expandable && 'row-motion not-aria-expanded:hover:bg-hover'"
                @click="props.expandable && toggle()"
            >
                <span class="flex justify-center text-key group-aria-expanded/row:text-white"><span v-if="props.expandable" class="sign"/></span>
                <span class="min-w-0">
                    <b class="text-base">{{ props.title }}</b>
                    <span v-if="props.text" class="block">{{ props.text }} <span v-if="props.tag" class="corner ml-1 inline-block bg-number/12 px-2.75 py-px text-xs text-number group-aria-expanded/row:bg-white group-aria-expanded/row:text-accent">{{ props.tag }}</span></span>
                </span>
                <span class="text-dimmed group-aria-expanded/row:text-white max-sm:col-start-2">{{ props.detail }}</span>
            </component>
        </component>
        <div
            v-if="props.expandable"
            :id="`${props.name}-details`"
            class="grid transition-all ease-out print:visible print:grid-rows-open"
            :class="open ? 'grid-rows-open duration-400' : 'invisible grid-rows-closed duration-300'"
            :inert="!open"
        >
            <div class="min-h-0 overflow-hidden">
                <!-- the text comes in once there is room for it and leaves before the row closes -->
                <div class="pt-1.5 transition-opacity ease-out print:opacity-100" :class="open ? 'delay-100 duration-300' : 'opacity-0 duration-150'"><slot/></div>
            </div>
        </div>
    </div>
</template>
