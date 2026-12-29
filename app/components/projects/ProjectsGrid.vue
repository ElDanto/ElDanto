<script setup lang="ts">
    interface Cell { col: number, row: number, w: number, h: number }
    interface Box { x: number, y: number, width: number, height: number, opacity: string }

    const props = defineProps<{
        projects: Tile[]
        compact?: boolean
        target?: string
    }>()

    const grid = useTemplateRef<HTMLElement>('grid')

    const COLS = 3
    const SHAPES = [
        { w: 1, h: 4, weight: 3 },
        { w: 1, h: 3, weight: 4 },
        { w: 2, h: 2, weight: 3 },
        { w: 1, h: 2, weight: 1.5 },
        { w: 2, h: 3, weight: 1 },
        { w: 3, h: 2, weight: 0.3 },
    ]
    const EASING = 'cubic-bezier(.2, 0, 0, 1)'

    const boxes = new Map<string, Box>()
    let height = 0

    const methods = {
        random(seed: number): () => number {
            return () => {
                seed = (seed + 0x6D2B79F5) | 0
                let x = Math.imul(seed ^ (seed >>> 15), 1 | seed)
                x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
                return ((x ^ (x >>> 14)) >>> 0) / 4294967296
            }
        },
        hash: (text: string): number => [...text].reduce((acc, char) => (Math.imul(acc, 31) + char.charCodeAt(0)) | 0, 7),
        pack(count: number, seed: number): Cell[] {
            const random = methods.random(seed)
            const heights = Array<number>(COLS).fill(0)
            const cells: Cell[] = []
            let budget = 20000
            const place = (left: number): boolean => {
                if (!left) return heights.every((height) => height === heights[0])
                if (--budget < 0) return false
                const row = Math.min(...heights)
                const col = heights.indexOf(row)
                let flat = 1
                while (col + flat < COLS && heights[col + flat] === row) flat++
                const prev = cells.at(-1)

                const options = SHAPES
                    .filter((shape) => shape.w <= flat)
                    .map((shape) => ({ shape, key: random() ** (1 / (shape.weight * (prev?.w === shape.w && prev.h === shape.h ? 0.25 : 1))) }))
                    .sort((a, b) => b.key - a.key)
                for (const { shape } of options) {
                    cells.push({ col: col + 1, row: row + 1, w: shape.w, h: shape.h })
                    for (let i = col; i < col + shape.w; i++) heights[i]! += shape.h

                    if (Math.max(...heights) - Math.min(...heights) <= 4 && place(left - 1)) return true
                    for (let i = col; i < col + shape.w; i++) heights[i]! -= shape.h
                    cells.pop()
                }
                return false
            }
            if (place(count)) return cells

            return Array.from({ length: count }, (_, index) => {
                const row = Math.floor(index / COLS) * 2 + 1
                const rest = count % COLS
                if (rest && index >= count - rest) return { col: rest === 2 && index === count - 1 ? 2 : 1, row, w: rest === 1 ? 3 : index === count - 1 ? 2 : 1, h: 2 }
                return { col: (index % COLS) + 1, row, w: 1, h: 2 }
            })
        },
        style(index: number): Record<string, string> | undefined {
            const cell = cells.value[index]
            return cell && { '--tile-col': `${cell.col} / span ${cell.w}`, '--tile-row': `${cell.row} / span ${cell.h}` }
        },
        tiles: (): HTMLElement[] => [...grid.value?.children ?? []].filter((element): element is HTMLElement => element instanceof HTMLElement && element.dataset.leaving === undefined),
        measure(): void {
            const parent = grid.value
            if (!parent) return
            const origin = parent.getBoundingClientRect()
            height = origin.height
            boxes.clear()
            for (const element of methods.tiles()) {
                const { x, y, width, height } = element.getBoundingClientRect()
                boxes.set(element.dataset.id ?? '', { x: x - origin.x, y: y - origin.y, width, height, opacity: getComputedStyle(element).opacity })
                element.getAnimations().forEach((animation) => animation instanceof CSSTransition || animation.cancel())
            }
            parent.getAnimations().forEach((animation) => animation.cancel())
        },
        // Tiles keep their identity through a filter: the ones that stay move and change size, new ones fade in
        move(): void {
            const parent = grid.value
            if (!parent || !boxes.size || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
            const origin = parent.getBoundingClientRect()
            if (Math.abs(origin.height - height) > 1) parent.animate([{ height: `${height}px` }, { height: `${origin.height}px` }], { duration: 450, easing: EASING })
            const next = methods.tiles().map((element) => ({ element, box: element.getBoundingClientRect(), before: boxes.get(element.dataset.id ?? '') }))
            for (const { element, box, before } of next) {
                if (!before) {
                    element.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 350, delay: 100, easing: EASING, fill: 'backwards' })
                    continue
                }
                const x = before.x - (box.x - origin.x)
                const y = before.y - (box.y - origin.y)
                if (Math.abs(x) + Math.abs(y) + Math.abs(before.width - box.width) + Math.abs(before.height - box.height) < 1) continue
                element.animate([
                    { transform: `translate(${x}px, ${y}px)`, width: `${before.width}px`, height: `${before.height}px`, opacity: before.opacity },
                    { transform: 'none', width: `${box.width}px`, height: `${box.height}px`, opacity: 1 },
                ], { duration: 450, easing: EASING })
            }
        },
        leave(target: Element, done: () => void): void {
            const element = target as HTMLElement
            const box = boxes.get(element.dataset.id ?? '')
            if (!box || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return done()
            element.dataset.leaving = ''
            // without gridArea the offsets are counted from the cell of the tile, not from the grid
            Object.assign(element.style, { gridArea: 'auto', position: 'absolute', left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px`, pointerEvents: 'none' })
            element.animate([{ opacity: box.opacity }, { opacity: 0, transform: 'scale(.96)' }], { duration: 220, easing: EASING, fill: 'forwards' }).finished.then(done, done)
        },
    }

    const cells = computed<Cell[]>(() => methods.pack(props.projects.length, methods.hash(props.projects.map((project) => project.id).join())))

    watch(() => props.projects, methods.measure, { flush: 'pre' })
    watch(() => props.projects, methods.move, { flush: 'post' })
</script>

<template>
    <div ref="grid" data-tiles class="relative grid grid-cols-1 content-start gap-2.5 max-sm:gap-2" :class="!props.compact && 'sm:grid-cols-2 lg:auto-rows-tile lg:grid-cols-3'">
        <TransitionGroup :css="false" @leave="methods.leave">
            <ProjectsItem
                v-for="(project, index) in props.projects"
                :key="project.id"
                :project
                :compact="props.compact"
                :class="!props.compact && 'lg:tile'"
                :style="methods.style(index)"
                :data-id="project.id"
                :data-cut="index % 2 ? 'tr' : 'bl'"
                :target="props.target"
            />
        </TransitionGroup>
    </div>
</template>
