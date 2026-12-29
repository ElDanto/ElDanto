<script setup lang="ts">
    const props = defineProps<{
        project: Tile
        compact?: boolean
        target?: string
    }>()

    const { locale } = useI18n()
</script>

<template>
    <article class="cut group/tile relative flex min-w-0 flex-col">
        <div class="relative flex min-h-0 grow items-center justify-center overflow-hidden bg-inner p-6 lg:py-3" :class="props.compact ? 'aspect-video' : 'max-lg:aspect-video'" :style="{ background: props.project.bg }">
            <ProjectsDeck v-if="props.project.images?.length" :id="props.project.id" :images="props.project.images" :name="props.project.name" :bg="props.project.bg"/>
            <CommonImage
                v-if="props.project.logo?.dark || props.project.logo?.light"
                :src="props.project.logo"
                alt=""
                width="480"
                height="160"
                fit="inside"
                densities="1x"
                loading="lazy"
                class="h-full max-h-1/2 min-h-6 w-full max-w-2/3 object-contain opacity-80 grayscale transition-all duration-300 ease-out group-hover/tile:opacity-100 group-hover/tile:grayscale-0 group-has-focus-visible/tile:opacity-100 group-has-focus-visible/tile:grayscale-0"
            />
            <span v-else aria-hidden="true" class="text-center text-xl/tight font-bold text-dimmed transition-colors duration-300 ease-out group-hover/tile:text-default group-has-focus-visible/tile:text-default">{{ props.project.name }}</span>
        </div>
        <div class="tile-caption shrink-0 bg-panel px-4.5 py-2.5 group-hover/tile:bg-accent group-hover/tile:text-white group-has-focus-visible/tile:bg-accent group-has-focus-visible/tile:text-white">
            <div class="flex items-center justify-between gap-3">
                <h3 class="truncate"><NuxtLink :to="`/${locale}/projects/${props.project.id}`" :target="props.target" prefetch-on="interaction" class="after:absolute after:inset-0 after:z-10">{{ props.project.name }}</NuxtLink></h3>
                <NuxtIcon name="mingcute:arrow-right-up-line" class="size-4 shrink-0"/>
            </div>
            <div class="grid grid-rows-open overflow-hidden transition-all duration-400 ease-out" :class="!props.compact && 'lg:grid-rows-closed lg:opacity-0 lg:group-hover/tile:grid-rows-open lg:group-hover/tile:opacity-100 lg:group-has-focus-visible/tile:grid-rows-open lg:group-has-focus-visible/tile:opacity-100'">
                <div class="min-h-0">
                    <MDC v-if="props.project.description" :value="props.project.description" class="md line-clamp-2"/>
                    <p v-if="props.project.tags?.length" class="line-clamp-1">{{ props.project.tags.map((tag) => `#${tag}`).join(' ') }}</p>
                </div>
            </div>
        </div>
    </article>
</template>
