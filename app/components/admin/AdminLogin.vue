<script setup lang="ts">
    const props = defineProps<{ error?: string }>()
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
    <main class="m-auto w-full max-w-sm">
        <form class="cut flex flex-col gap-3.5 bg-panel p-5.5" data-cut="tr" @submit.prevent="login">
            <div>
                <h1 class="text-xl/tight">Sign in</h1>
                <p class="mt-1 text-dimmed">Use your Clarity account</p>
            </div>
            <NuxtInput v-model.trim="state.username" variant="soft" name="username" aria-label="Username" placeholder="Username" autocomplete="username" required size="lg" icon="mingcute:user-3-line"/>
            <NuxtInput v-model="state.password" variant="soft" name="password" aria-label="Password" placeholder="Password" type="password" autocomplete="current-password" required size="lg" icon="mingcute:lock-line"/>
            <p v-if="state.error || props.error" role="alert" class="text-number">{{ state.error || props.error }}</p>
            <NuxtButton type="submit" block :loading="state.busy">Sign in</NuxtButton>
        </form>
    </main>
</template>
