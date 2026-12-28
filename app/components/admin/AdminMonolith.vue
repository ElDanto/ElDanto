<script setup lang="ts">
    import fragment from '~/assets/shaders/monolith.frag?raw'
    import { logo } from '~/lib/logo'

    const color = useRuntimeConfig().public.theme.accent
    const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
    const vertex = `#version 300 es
        void main() {
            vec2 point = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
            gl_Position = vec4(point * 2.0 - 1.0, 0.0, 1.0);
        }`
    let dispose: (() => void) | undefined

    const state = ref<{ fallback?: boolean }>({})

    function start(element: HTMLCanvasElement): (() => void) | undefined {
        const gl = element.getContext('webgl2', { alpha: false, depth: false, powerPreference: 'low-power' })
        if (!gl) return
        const program = gl.createProgram()
        if (!program) return
        for (const [type, source] of [
            [gl.VERTEX_SHADER, vertex],
            [gl.FRAGMENT_SHADER, fragment.replaceAll('VERTICES', String(logo.outline.length))],
        ] as const) {
            const shader = gl.createShader(type)
            if (!shader) {
                gl.deleteProgram(program)
                return
            }
            gl.shaderSource(shader, source)
            gl.compileShader(shader)
            gl.attachShader(program, shader)
            gl.deleteShader(shader)
        }
        gl.linkProgram(program)
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            gl.deleteProgram(program)
            return
        }
        gl.useProgram(program)
        gl.uniform2fv(gl.getUniformLocation(program, 'outline[0]'), logo.outline.flat().map(n => n / 27))
        gl.uniform3fv(gl.getUniformLocation(program, 'accent'), [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255))
        const phase = gl.getUniformLocation(program, 'phase')
        const reduced = matchMedia('(prefers-reduced-motion: reduce)')
        let frame = 0
        let last = 0
        function draw(now: number): void {
            if (!gl) return
            if (now - last >= 1000 / 30 - 1 || !last) {
                gl.uniform1f(phase, reduced.matches ? 0 : now * Math.PI / 6000)
                gl.drawArrays(gl.TRIANGLES, 0, 3)
                last = now
            }
            if (!reduced.matches) frame = requestAnimationFrame(draw)
        }
        const resize = () => {
            cancelAnimationFrame(frame)
            const scale = Math.min(devicePixelRatio, 2, 1920 / Math.max(element.clientWidth, element.clientHeight))
            element.width = Math.round(element.clientWidth * scale)
            element.height = Math.round(element.clientHeight * scale)
            gl.viewport(0, 0, element.width, element.height)
            gl.uniform2f(gl.getUniformLocation(program, 'resolution'), element.width, element.height)
            gl.uniform1f(gl.getUniformLocation(program, 'pitch'), (element.clientWidth < 640 ? 5 : 7) * scale)
            last = 0
            draw(performance.now())
        }
        const observer = new ResizeObserver(resize)
        observer.observe(element)
        reduced.addEventListener('change', resize)
        return () => {
            observer.disconnect()
            reduced.removeEventListener('change', resize)
            cancelAnimationFrame(frame)
            gl.deleteProgram(program)
        }
    }

    onMounted(() => {
        if (canvas.value) dispose = start(canvas.value)
        if (!dispose) state.value.fallback = true
    })
    onBeforeUnmount(() => dispose?.())
</script>

<template>
    <div v-if="state.fallback" class="flex min-h-0 flex-1 justify-center overflow-hidden">
        <LayoutLogo variant="auto" class="max-w-xl p-4"/>
    </div>
    <canvas v-else ref="canvas" class="pointer-events-none fixed inset-0 size-full" aria-hidden="true"/>
</template>
