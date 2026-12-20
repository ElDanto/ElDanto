<script setup lang="ts">
    import type { ComponentPublicInstance } from 'vue'

    const props = defineProps<{
        images: string[]
        label: string
        id?: string
    }>()
    const open = defineModel<boolean | undefined>('open')
    const index = defineModel<number>('index', { default: 0 })

    const { t } = useI18n()

    const image = useTemplateRef<ComponentPublicInstance>('image')

    const MAX = 4
    const DOUBLE = 2.5

    const touch: {
        pointers: Map<number, { x: number, y: number }>
        start?: { x: number, y: number }
        pinch?: { distance: number, scale: number }
        tap: { time: number, x: number, y: number }
    } = { pointers: new Map(), tap: { time: 0, x: 0, y: 0 } }

    const state = ref<{ direction: 1 | -1, gesture?: boolean, zoom: { scale: number, x: number, y: number } }>({
        direction: 1,
        zoom: { scale: 1, x: 0, y: 0 },
    })

    const methods = {
        step(delta: 1 | -1): void {
            const count = props.images.length
            if (count < 2) return
            state.value.direction = delta
            index.value = (index.value + delta + count) % count
        },
        select(value: number): void {
            state.value.direction = value >= index.value ? 1 : -1
            index.value = value
        },
        zoom: {
            clamp(): void {
                const element = image.value?.$el as HTMLImageElement | undefined
                if (!element) return
                const zoom = state.value.zoom
                const x = Math.max(0, (element.offsetWidth * zoom.scale - element.offsetWidth) / 2)
                const y = Math.max(0, (element.offsetHeight * zoom.scale - element.offsetHeight) / 2)
                zoom.x = Math.min(x, Math.max(-x, zoom.x))
                zoom.y = Math.min(y, Math.max(-y, zoom.y))
            },
            at(scale: number, x: number, y: number): void {
                const element = image.value?.$el as HTMLImageElement | undefined
                if (!element) return
                const zoom = state.value.zoom
                const next = Math.min(MAX, Math.max(1, scale))
                const rect = element.getBoundingClientRect()
                const ratio = next / zoom.scale
                zoom.x += (x - (rect.left + rect.width / 2)) * (1 - ratio)
                zoom.y += (y - (rect.top + rect.height / 2)) * (1 - ratio)
                zoom.scale = next
                if (next === 1) Object.assign(zoom, { x: 0, y: 0 })
                methods.zoom.clamp()
            },
            toggle(x: number, y: number): void {
                methods.zoom.at(zoomed.value ? 1 : DOUBLE, x, y)
            },
            step(delta: 1 | -1): void {
                const rect = (image.value?.$el as HTMLImageElement | undefined)?.getBoundingClientRect()
                if (rect) methods.zoom.at(state.value.zoom.scale + delta / 2, rect.left + rect.width / 2, rect.top + rect.height / 2)
            },
            reset(): void {
                state.value.zoom = { scale: 1, x: 0, y: 0 }
                state.value.gesture = undefined
            },
        },
        pointer: {
            distance(): number {
                const [a, b] = [...touch.pointers.values()]
                return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
            },
            center(): { x: number, y: number } {
                const [a, b] = [...touch.pointers.values()]
                return a && b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : { x: 0, y: 0 }
            },
            down(event: PointerEvent): void {
                if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return

                try { (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId) } catch { }
                touch.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
                state.value.gesture = true
                if (touch.pointers.size === 2) {
                    touch.pinch = { distance: methods.pointer.distance(), scale: state.value.zoom.scale }
                    touch.start = undefined
                } else if (touch.pointers.size === 1) {
                    touch.start = { x: event.clientX, y: event.clientY }
                }
            },
            move(event: PointerEvent): void {
                const prev = touch.pointers.get(event.pointerId)
                if (!prev) return
                const point = { x: event.clientX, y: event.clientY }
                touch.pointers.set(event.pointerId, point)
                if (touch.pinch && touch.pointers.size === 2) {
                    const center = methods.pointer.center()
                    methods.zoom.at(touch.pinch.scale * methods.pointer.distance() / touch.pinch.distance, center.x, center.y)
                } else if (touch.pointers.size === 1 && zoomed.value) {
                    state.value.zoom.x += point.x - prev.x
                    state.value.zoom.y += point.y - prev.y
                    methods.zoom.clamp()
                }
            },
            up(event: PointerEvent): void {
                if (!touch.pointers.has(event.pointerId)) return
                touch.pointers.delete(event.pointerId)

                if (touch.pointers.size) { touch.pinch = undefined; return }
                state.value.gesture = undefined
                if (touch.pinch) {
                    touch.pinch = undefined
                    if (state.value.zoom.scale < 1.05) methods.zoom.reset()
                    return
                }
                if (!touch.start || event.type === 'pointercancel') return
                const dx = event.clientX - touch.start.x
                const dy = event.clientY - touch.start.y
                touch.start = undefined

                if (!zoomed.value && event.pointerType !== 'mouse' && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
                    methods.step(dx < 0 ? 1 : -1)
                    return
                }

                if (event.pointerType === 'mouse' || Math.hypot(dx, dy) >= 10) return
                const near = Math.hypot(event.clientX - touch.tap.x, event.clientY - touch.tap.y) < 30
                if (event.timeStamp - touch.tap.time < 300 && near) {
                    methods.zoom.toggle(event.clientX, event.clientY)
                    touch.tap.time = 0
                } else {
                    touch.tap = { time: event.timeStamp, x: event.clientX, y: event.clientY }
                }
            },
        },
        wheel(event: WheelEvent): void {
            if (!event.ctrlKey && !event.metaKey) return
            event.preventDefault()
            methods.zoom.at(state.value.zoom.scale * Math.exp(-event.deltaY * 0.01), event.clientX, event.clientY)
        },
    }

    const current = computed<string | undefined>(() => props.images[index.value])
    const zoomed = computed<boolean>(() => state.value.zoom.scale > 1.01)

    const transform = computed<{ transform: string, transition?: string, cursor: string }>(() => ({
        transform: `translate(${state.value.zoom.x}px, ${state.value.zoom.y}px) scale(${state.value.zoom.scale})`,
        transition: state.value.gesture ? 'none' : undefined,
        cursor: zoomed.value ? 'grab' : 'zoom-in',
    }))

    watch(index, methods.zoom.reset)
    watch(open, (value) => { if (!value) methods.zoom.reset() })
    watch(() => props.images.length, (count) => {
        index.value = Math.max(0, Math.min(index.value, count - 1))
        if (!count) open.value = undefined
    })
</script>

<template>
    <CommonModal
        v-model:open="open"
        :title="props.label"
        :description="`${index + 1} / ${props.images.length}`"
        @keydown.left.prevent="methods.step(-1)"
        @keydown.right.prevent="methods.step(1)"
    >
        <template #actions>
            <NuxtButton square color="neutral" variant="soft" icon="mingcute:minimize-line" :disabled="state.zoom.scale <= 1" :aria-label="t('labels.zoom_out')" @click="methods.zoom.step(-1)"/>
            <NuxtButton square color="neutral" variant="soft" icon="mingcute:add-line" :disabled="state.zoom.scale >= MAX" :aria-label="t('labels.zoom_in')" @click="methods.zoom.step(1)"/>
        </template>

        <div class="grid min-h-0 flex-1 items-center gap-2.5 max-sm:gap-2" :class="props.images.length > 1 && 'sm:grid-cols-viewer'">
            <button v-if="props.images.length > 1" type="button" data-cut="tl" class="cut cut-small flex h-14 items-center justify-center bg-accent text-white hover:brightness-115 max-sm:hidden" :aria-label="t('labels.previous')" @click="methods.step(-1)"><NuxtIcon name="mingcute:arrow-left-line" class="size-5"/></button>
            <div
                data-cut="tr"
                class="cut relative flex h-full min-h-0 touch-none items-center justify-center overflow-hidden bg-panel p-4 select-none"
                @pointerdown="methods.pointer.down"
                @pointermove="methods.pointer.move"
                @pointerup="methods.pointer.up"
                @pointercancel="methods.pointer.up"
                @wheel="methods.wheel"
                @dblclick="(event) => methods.zoom.toggle(event.clientX, event.clientY)"
            >
                <Transition
                    mode="out-in"
                    enter-active-class="duration-300 ease-out"
                    leave-active-class="duration-150 ease-out"
                    :enter-from-class="state.direction > 0 ? 'opacity-0 translate-x-8' : 'opacity-0 -translate-x-8'"
                    :leave-to-class="state.direction > 0 ? 'opacity-0 -translate-x-8' : 'opacity-0 translate-x-8'"
                >
                    <CommonProgressive
                        v-if="current"
                        ref="image"
                        :key="current"
                        :src="current"
                        :steps="[128, 1920]"
                        :quality="75"
                        :style="transform"
                        :alt="`${props.label}, ${index + 1} / ${props.images.length}`"
                        draggable="false"
                        class="relative max-h-full max-w-full object-contain transition-all duration-300 ease-out select-none"
                    />
                </Transition>
            </div>
            <button v-if="props.images.length > 1" type="button" data-cut="tr" class="cut cut-small flex h-14 items-center justify-center bg-accent text-white hover:brightness-115 max-sm:hidden" :aria-label="t('labels.next')" @click="methods.step(1)"><NuxtIcon name="mingcute:arrow-right-line" class="size-5"/></button>
        </div>

        <template #footer>
            <footer v-if="props.images.length > 1" class="flex shrink-0 items-center justify-center">
                <GalleryThumbnails :model-value="index" :images="props.images" :label="props.label" class="min-w-0" @update:model-value="methods.select"/>
            </footer>
        </template>
    </CommonModal>
</template>
