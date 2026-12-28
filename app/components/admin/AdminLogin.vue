<script setup lang="ts">
    defineProps<{ error?: string }>()
    const emit = defineEmits<{ login: [] }>()
    const state = ref<{ username?: string, password?: string, busy?: boolean, error?: string }>({})

    async function login() {
        if (state.value.busy) return
        state.value.busy = true
        state.value.error = undefined
        try {
            const { username, password } = state.value
            await $fetch('/content/api/auth/login', { method: 'POST', body: { username, password } })
            emit('login')
        } catch (error) {
            const status = error instanceof Error && 'status' in error ? error.status : undefined
            state.value.error = status === 401 ? 'Incorrect username or password' : status === 429 ? 'Try again in a minute.' : 'Clarity is unavailable'
        } finally {
            state.value.password = undefined
            state.value.busy = undefined
        }
    }
</script>

<template>
    <main class="dark fixed inset-0 flex flex-col overflow-y-auto bg-black text-white">
        <AdminMonolith/>
        <div class="relative mt-auto flex shrink-0 justify-center p-4">
            <form class="flex w-full max-w-md flex-col gap-4 border border-default bg-black p-6" @submit.prevent="login">
                <div class="flex flex-col gap-2">
                    <span role="heading" aria-level="1" class="text-3xl font-bold">Sign in</span>
                    <p class="text-sm text-muted">Use your Clarity account</p>
                </div>
                <div class="flex flex-col gap-2">
                    <NuxtInput v-model.trim="state.username" name="username" aria-label="Username" placeholder="Username" autocomplete="username" required size="lg" icon="mingcute:user-3-line"/>
                    <NuxtInput v-model="state.password" name="password" aria-label="Password" placeholder="Password" type="password" autocomplete="current-password" required size="lg" icon="mingcute:lock-line"/>
                </div>
                <p v-if="state.error || error" role="alert" class="text-error">{{ state.error || error }}</p>
                <NuxtButton type="submit" size="xl" block icon="mingcute:enter-door-line" :loading="state.busy" class="justify-center py-4">Sign in with Clarity</NuxtButton>
            </form>
        </div>
    </main>
</template>
