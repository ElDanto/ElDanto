<script setup lang="ts">
    import { useEventListener, useStorage } from '@vueuse/core'
    import Logo from '~/assets/svg/logo.svg?raw'
    import { useAdminStore } from '~/stores/admin'

    const admin = useAdminStore()
    const route = useRoute()
    const collapsed = useStorage<boolean | undefined>('admin-sidebar-collapsed', undefined, undefined, {
        serializer: { read: value => value === 'true' || undefined, write: String },
    })
    const workspace = useTemplateRef<HTMLElement>('workspace')

    const links = [
        { path: '/admin', label: 'Users', slug: 'users', icon: 'mingcute:group-line' },
        { path: '/admin/content', label: 'Content', slug: 'content', icon: 'mingcute:folder-open-line' },
        { path: '/admin/requests', label: 'Requests', slug: 'requests', icon: 'mingcute:inbox-line' },
    ]

    const active = computed<(typeof links)[number]>(() => links.find(link => link.path === route.path) ?? links[0]!)

    useHead({ htmlAttrs: { lang: 'en' }, title: () => `${admin.state.user ? active.value.label : 'Sign in'} · xlsft`, meta: [{ name: 'robots', content: 'noindex' }] })
    useEventListener('focus', admin.check)
    watch(() => route.path, () => {
        workspace.value?.scrollTo(0, 0)
        void admin.check()
    })
    await admin.check()
</script>

<template>
    <div :class="{ 'admin-panel': admin.state.user }" class="admin-actions flex h-dvh flex-col bg-default text-sm md:flex-row">
        <template v-if="admin.state.user">
            <aside class="flex shrink-0 flex-col border-b border-default bg-elevated md:border-r md:border-b-0" :class="collapsed ? 'md:w-16' : 'md:w-60'">
                <div class="flex h-14 shrink-0 items-center justify-between px-4 md:border-b md:border-default" :class="collapsed && 'md:justify-center'">
                    <a href="/" aria-label="Open site" :class="collapsed && 'md:hidden'" v-html="Logo"/>
                    <button class="hidden size-8 items-center justify-center text-muted hover:text-default md:flex" :aria-label="collapsed ? 'Expand sidebar' : 'Collapse sidebar'" :aria-expanded="!collapsed" @click="collapsed = !collapsed || undefined">
                        <NuxtIcon :name="collapsed ? 'mingcute:layout-leftbar-open-line' : 'mingcute:layout-leftbar-close-line'" class="size-5"/>
                    </button>
                    <div class="flex items-center gap-2 md:hidden">
                        <NuxtColorModeButton variant="ghost"/>
                        <NuxtButton icon="mingcute:exit-line" variant="ghost" color="neutral" aria-label="Sign out" :loading="admin.state.busy" @click="admin.logout"/>
                    </div>
                </div>
                <nav aria-label="Administration" class="flex gap-1 px-2 md:flex-col md:py-5" :class="!collapsed && 'md:px-3'">
                    <span v-if="!collapsed" class="mb-2 hidden px-3 text-xs tracking-wider text-muted uppercase md:block">Management</span>
                    <NuxtLink v-for="link in links" :key="link.path" :to="link.path" :aria-label="link.label" :title="link.label" class="terminal-link flex min-h-11 items-center justify-center max-md:flex-1 max-md:border-b-2 md:min-h-10 md:border-l-2" :class="[active.path === link.path ? 'border-primary bg-primary/10' : 'border-transparent hover:bg-primary/5', !collapsed && 'md:justify-start md:px-3']">
                        <span class="flex items-center gap-3 max-md:text-xs" :class="active.path === link.path ? 'text-primary' : 'text-muted hover:text-default'">
                            <NuxtIcon :name="link.icon" class="size-4.5 shrink-0 max-sm:hidden"/>
                            <span :class="collapsed && 'md:hidden'">{{ link.label }}</span>
                        </span>
                    </NuxtLink>
                </nav>
                <div class="mt-auto hidden items-center gap-3 border-t border-default p-4 md:flex">
                    <template v-if="!collapsed">
                        <AdminAvatar :seed="admin.state.user.id"/>
                        <div class="min-w-0 flex-1">
                            <p class="truncate font-semibold">{{ admin.state.user.username }}</p>
                            <p class="text-xs text-muted">{{ admin.state.user.role }}</p>
                        </div>
                    </template>
                    <NuxtButton icon="mingcute:exit-line" variant="ghost" color="neutral" aria-label="Sign out" title="Sign out" :loading="admin.state.busy" @click="admin.logout"/>
                </div>
                <p v-if="admin.state.error" role="alert" class="p-2 text-error">{{ admin.state.error }}</p>
            </aside>
            <main class="flex min-h-0 min-w-0 flex-1 flex-col">
                <header class="hidden h-14 shrink-0 items-center gap-4 border-b border-default px-6 md:flex">
                    <CommonHighlight :text="`\0d~/admin/\0p${active.slug}`"/>
                    <a href="/" target="_blank" rel="noopener" class="terminal-link ml-auto flex items-center gap-2 px-2 py-1.5">
                        <span class="text-muted">Open site</span>
                        <NuxtIcon name="mingcute:arrow-right-up-line" class="size-4"/>
                    </a>
                    <span class="h-4 border-l border-default"/>
                    <NuxtColorModeButton variant="ghost"/>
                </header>
                <div ref="workspace" :key="admin.state.user.id" class="flex min-h-0 flex-1 flex-col overflow-auto">
                    <slot/>
                </div>
            </main>
        </template>
        <AdminLogin v-else :error="admin.state.error" @login="admin.check"/>
    </div>
</template>
