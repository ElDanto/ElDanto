// The button next to the counter on the first screen opens the stack further down the page
export const useSkillsStore = defineStore('skills', () => {
    const open = ref<boolean>()

    function reveal(): void {
        open.value = true
        const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
        document.getElementById('skills')?.scrollIntoView({ block: 'center', behavior })
    }

    return { open, reveal }
})
