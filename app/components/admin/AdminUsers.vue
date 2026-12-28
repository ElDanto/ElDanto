<script setup lang="ts">
    import type { AdminUser } from '#shared/types/admin'
    import { useAdminStore } from '~/stores/admin'

    type Account = AdminUser & { createdAt: string }
    type Sort = 'username' | 'role' | 'createdAt'

    const admin = useAdminStore()
    const { data, pending, error, refresh } = await useFetch<Account[]>('/content/api/users', { retry: 0, cache: 'no-store' })

    const roles = ['root', 'admin', 'moderator', 'guest'] as const
    const columns = [
        { key: 'username', label: 'User' },
        { key: 'role', label: 'Role' },
        { key: 'createdAt', label: 'Created' },
    ] as const
    const state = ref<{ query?: string, role?: AdminUser['role'], sort: Sort, ascending?: boolean }>({ sort: 'createdAt' })
    const methods = {
        sort(key: Sort) {
            state.value.ascending = key !== state.value.sort || !state.value.ascending || undefined
            state.value.sort = key
        },
        reset() {
            state.value.role = undefined
            state.value.query = undefined
        }
    }

    const accounts = computed<Account[]>(() => {
        const { role, sort, ascending } = state.value
        const query = state.value.query?.trim().toLowerCase()
        return (data.value ?? []).filter(user => (!role || user.role === role)
            && (!query || user.username.toLowerCase().includes(query) || user.id.toLowerCase().includes(query)))
            .sort((a, b) => a[sort].localeCompare(b[sort], 'en', { numeric: true }) * (ascending ? 1 : -1))
    })
</script>

<template>
    <AdminList title="Users" subtitle="Clarity accounts and roles" :count="data?.length" :pending="pending" :failed="error?.statusCode" :empty="!accounts.length ? data?.length ? 'No results found' : 'No users yet' : undefined" @refresh="refresh()">
        <template #toolbar>
            <AdminSearch v-model="state.query" placeholder="Username or ID"/>
            <label class="relative ml-auto flex h-10 xl:ml-0 shrink-0 items-center gap-2 border border-default px-3 focus-within:border-primary hover:border-primary">
                <NuxtIcon name="mingcute:filter-line" class="size-4" :class="state.role ? 'text-primary' : 'text-muted'"/>
                <span class="max-sm:hidden" :class="state.role && 'text-primary'">{{ state.role ?? 'All roles' }}</span>
                <NuxtIcon name="mingcute:down-line" class="size-4 text-muted max-sm:hidden"/>
                <select v-model="state.role" aria-label="Filter by role" class="absolute inset-0 size-full cursor-pointer opacity-0">
                    <option :value="undefined">All roles</option>
                    <option v-for="role in roles" :key="role" :value="role">{{ role }}</option>
                </select>
            </label>
        </template>
        <template #reset>
            <NuxtButton v-if="state.role || state.query" variant="outline" @click="methods.reset">Reset filters</NuxtButton>
        </template>
        <table class="w-full text-left">
            <thead class="border-b border-default bg-muted text-xs text-muted">
                <tr>
                    <th v-for="column in columns" :key="column.key" class="px-3 font-normal whitespace-nowrap sm:px-4 lg:px-5" :class="column.key === 'createdAt' && 'hidden sm:table-cell'" :aria-sort="state.sort === column.key ? state.ascending ? 'ascending' : 'descending' : 'none'">
                        <button class="-mx-2 flex h-9 items-center gap-2 px-2" :class="column.key === 'createdAt' && 'ml-auto'" @click="methods.sort(column.key)">
                            {{ column.label }}
                            <NuxtIcon v-if="state.sort === column.key" :name="!state.ascending ? 'mingcute:arrow-down-line' : 'mingcute:arrow-up-line'" class="size-3.5 text-primary"/>
                        </button>
                    </th>
                </tr>
            </thead>
            <tbody class="divide-y divide-default">
                <tr v-for="user in accounts" :key="user.id" class="admin-row">
                    <td class="p-3 sm:px-4 lg:w-1/2 lg:px-5">
                        <div class="flex items-center gap-2 sm:gap-3">
                            <AdminAvatar :seed="user.id" class="max-sm:size-6"/>
                            <div class="min-w-0">
                                <div class="flex flex-wrap items-center gap-x-2">
                                    <strong class="font-semibold wrap-anywhere">{{ user.username }}</strong>
                                    <span v-if="user.id === admin.state.user?.id" class="text-xs text-muted">(you)</span>
                                </div>
                                <AdminCopy :value="user.id" label="Copy ID" compact class="text-xs">{{ user.id.slice(0, 8) }}</AdminCopy>
                            </div>
                        </div>
                    </td>
                    <td class="px-3 sm:px-4 lg:px-5">
                        <span class="inline-flex items-center gap-1.5 border px-2 py-1 text-xs" :class="user.role === 'root' || user.role === 'admin' ? 'border-primary/30 bg-primary/10 text-primary' : 'border-default text-muted'">
                            <NuxtIcon :name="user.role === 'root' ? 'mingcute:key-1-line' : user.role === 'admin' ? 'mingcute:shield-line' : 'mingcute:user-3-line'" class="size-3.5"/>{{ user.role }}
                        </span>
                        <p class="mt-1 text-xs text-muted sm:hidden">{{ new Date(user.createdAt).toLocaleDateString('en-GB', { dateStyle: 'medium' }) }}</p>
                    </td>
                    <td class="hidden px-4 text-right lg:px-5 text-muted tabular-nums sm:table-cell">{{ new Date(user.createdAt).toLocaleDateString('en-GB', { dateStyle: 'medium' }) }}</td>
                </tr>
            </tbody>
        </table>
        <template #footer>
            <p v-if="data?.length && accounts.length" class="py-3 text-xs text-muted">Showing {{ accounts.length }} of {{ data.length }}</p>
        </template>
    </AdminList>
</template>
