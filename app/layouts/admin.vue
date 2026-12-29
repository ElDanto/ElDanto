<script setup lang="ts">
    import { useEventListener } from '@vueuse/core'
    import { useAdminStore } from '~/stores/admin'

    const admin = useAdminStore()
    const route = useRoute()
    const theme = useColorMode()

    const links = [
        { path: '/admin', label: 'Users' },
        { path: '/admin/content', label: 'Content' },
        { path: '/admin/requests', label: 'Requests' },
    ]

    function toggle(): void {
        theme.preference = theme.value === 'dark' ? 'light' : 'dark'
    }

    const active = computed<(typeof links)[number]>(() => links.find((link) => link.path === route.path) ?? links[0]!)

    useHead({ htmlAttrs: { lang: 'en' }, title: () => `${admin.state.user ? active.value.label : 'Sign in'} / eldanto`, meta: [{ name: 'robots', content: 'noindex' }] })
    useEventListener('focus', admin.check)
    watch(() => route.path, () => { void admin.check() })
    await admin.check()
</script>

<template>
    <div class="mx-auto flex h-dvh max-w-screen-2xl flex-col gap-2.5 overflow-y-auto px-5 py-5.5 max-sm:gap-2 max-sm:p-3">
        <template v-if="admin.state.user">
            <header class="cut flex shrink-0 flex-wrap items-center gap-2.5 bg-panel p-2.5 pl-5.5 max-sm:pl-4" data-cut="tl">
                <a href="/" class="transition-colors hover:text-key"><span class="text-key">eldanto</span>@admin</a>
                <nav aria-label="Administration" class="flex gap-1.5 max-md:order-last max-md:w-full md:mr-auto md:ml-3">
                    <NuxtLink v-for="link in links" :key="link.path" :to="link.path" class="px-3 py-1.5 transition-colors" :class="active.path === link.path ? 'bg-accent text-white' : 'bg-chip hover:text-key'">{{ link.label }}</NuxtLink>
                </nav>
                <span class="text-dimmed max-md:mr-auto max-sm:hidden">{{ admin.state.user.username }}, {{ admin.state.user.role }}</span>
                <NuxtButton square color="neutral" variant="soft" class="max-sm:ml-auto" aria-label="Switch theme" title="Switch theme" @click="toggle"><NuxtIcon name="mingcute:sun-line" class="size-4.5 not-dark:hidden"/><NuxtIcon name="mingcute:moon-line" class="size-4.5 dark:hidden"/></NuxtButton>
                <NuxtButton square color="neutral" variant="soft" icon="mingcute:exit-line" aria-label="Sign out" title="Sign out" :loading="admin.state.busy" @click="admin.logout"/>
            </header>
            <p v-if="admin.state.error" role="alert" class="cut cut-row bg-panel px-5.5 py-2.5 text-number" data-cut="tr">{{ admin.state.error }}</p>
            <main :key="admin.state.user.id" class="flex min-h-0 flex-1 flex-col">
                <slot/>
            </main>
        </template>
        <AdminLogin v-else :error="admin.state.error" @login="admin.check"/>
    </div>
</template>
