<script setup lang="ts">
    import { logo, type Glyphs, type Shape } from '~/lib/logo'

    type Variant = 0 | 1 | 2 | 3 | 4 | 5

    const props = defineProps<{
        variant: Variant | 'auto'
    }>()

    const colorMode = useColorMode()

    const root = useTemplateRef<HTMLElement>('root')

    const sequence = [3, 4, 5, 0, 1, 2] as const
    let frame = 0
    let observer: IntersectionObserver | undefined
    const state = ref<{ shapes: Shape[], text?: Glyphs }>({ shapes: [] })

    const methods = {
        draw(variant: Variant, t: number): void {
            const dark = props.variant === 'auto' || colorMode.value === 'dark'
            const [ry, rx] = logo.pose(variant, t)
            state.value.text = variant === 4 ? markRaw(logo.ascii(ry, rx, dark)) : undefined
            let shapes: Shape[]
            if (variant === 0) shapes = logo.slices(ry, rx, dark)
            else if (variant < 3) shapes = logo.solid(ry, rx, variant === 1, dark)
            else if (variant === 3) shapes = logo.particles(t, ry, rx, dark)
            else if (variant === 5) shapes = logo.current(t, ry, rx, dark)
            else shapes = []
            state.value.shapes = markRaw(shapes)
        },
        bounce(): void {
            root.value?.animate([
                { transform: 'scale(1)' },
                { transform: 'scale(0.6)', offset: 0.2 },
                { transform: 'scale(1.25)', offset: 0.5 },
                { transform: 'scale(0.92)', offset: 0.75 },
                { transform: 'scale(1)' },
            ], { duration: 550, easing: 'ease-out' })
        },
    }

    if (props.variant !== 'auto' && props.variant < 3) methods.draw(props.variant, 0)

    watch(() => props.variant, methods.bounce)
    onMounted(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const still = (): Promise<void> => nextTick(() => methods.draw(props.variant === 'auto' ? sequence[0] : props.variant, props.variant === 2 ? 0 : 0.6))
            still()
            watch(() => props.variant, still)
            return
        }
        let index = 0
        let t = 0
        let last = performance.now()
        const tick = (now: number): void => {
            t += Math.min(0.05, (now - last) / 1000)
            last = now
            if (props.variant === 'auto') {
                // One burst for particles, four quarter turns for the stepped rotation.
                const duration = sequence[index] === 3 ? 5 : sequence[index] === 2 ? 6.4 : 6
                if (t >= duration) {
                    t -= duration
                    index = (index + 1) % sequence.length
                    methods.bounce()
                }
                methods.draw(sequence[index]!, t)
            } else methods.draw(props.variant, t)
            frame = requestAnimationFrame(tick)
        }
        observer = new IntersectionObserver(([entry]) => {
            cancelAnimationFrame(frame)
            if (entry?.isIntersecting) {
                last = performance.now()
                frame = requestAnimationFrame(tick)
            }
        })
        if (root.value) observer.observe(root.value)
    })
    onBeforeUnmount(() => {
        observer?.disconnect()
        cancelAnimationFrame(frame)
    })
</script>

<template>
    <span ref="root" class="block text-primary" :class="props.variant === 'auto' ? 'size-full' : 'size-13.5'" aria-hidden="true">
        <svg class="size-full" :viewBox="`${-logo.view / 2} ${-logo.view / 2} ${logo.view} ${logo.view}`" :width="logo.size" :height="logo.size" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path v-for="(shape, index) in state.shapes" :key="index" :d="shape.d" :style="shape.style"/>
            <text
                v-for="(glyph, index) in state.text?.glyphs"
                :key="`glyph-${index}`"
                :x="glyph.x"
                :y="glyph.y"
                :font-size="state.text?.size"
                :font-weight="state.text?.weight"
                :fill-opacity="glyph.opacity"
                fill="currentColor"
                dominant-baseline="hanging"
                font-family="ui-monospace, Menlo, monospace"
            >{{ glyph.char }}</text>
        </svg>
    </span>
</template>
