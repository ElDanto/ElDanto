<script setup lang="ts">
    import { refDebounced } from '@vueuse/core'

    const contacts = [
        { key: 'email', label: 'email', icon: 'mingcute:mail-line' },
        { key: 'phone', label: 'phone number', icon: 'mingcute:phone-line' },
        { key: 'telegram', label: 'Telegram', icon: 'mingcute:send-plane-line' },
    ] as const
    const state = ref<{ page: number, query?: string }>({ page: 1 })
    const search = refDebounced(computed<string | undefined>(() => {
        const query = state.value.query?.trim()
        return query?.length ? query : undefined
    }), 300)
    const { data, pending, error, refresh } = await useFetch('/api/admin/requests', {
        query: { page: toRef(state.value, 'page'), search }, retry: 0, cache: 'no-store',
    })

    function changePage(delta: number) {
        state.value.page += delta
    }

    watch(data, (result, _, cleanup) => {
        if (result?.workflow !== 'ready' || !result.items.some(item => !item.card)) return
        const timer = setInterval(() => {
            if (!pending.value && !document.hidden) void refresh()
        }, 15000)
        cleanup(() => clearInterval(timer))
    }, { immediate: true })
    watch(search, () => { state.value.page = 1 }, { flush: 'sync' })
</script>

<template>
    <AdminList title="Requests" subtitle="Contact requests from the assistant" :count="data?.total" :pending="pending" :failed="error?.statusCode" :empty="!data?.items.length ? search ? 'No results found' : 'No requests yet' : undefined" @refresh="refresh()">
        <template #toolbar>
            <AdminSearch v-model="state.query" placeholder="Search requests"/>
            <div v-if="state.page > 1 || data?.hasMore" class="ml-auto flex items-center gap-1 xl:ml-0">
                <NuxtButton :disabled="pending || state.page === 1" variant="ghost" icon="mingcute:left-line" aria-label="Previous page" @click="changePage(-1)"/>
                <span class="text-xs tabular-nums">{{ state.page }}</span>
                <NuxtButton :disabled="pending || !data?.hasMore" variant="ghost" icon="mingcute:right-line" aria-label="Next page" @click="changePage(1)"/>
            </div>
        </template>
        <template #reset>
            <NuxtButton v-if="search" variant="outline" @click="state.query = undefined">Reset search</NuxtButton>
        </template>
        <p v-if="data?.workflow === 'offline'" role="status" class="border-b border-default p-3 text-xs text-muted">Flow is unavailable. Stage changes are paused.</p>
        <div class="divide-y divide-default">
            <article v-for="(item, index) in data?.items" :key="item.card?.id ?? index" class="admin-row flex items-start gap-2 p-3 wrap-anywhere sm:gap-4 sm:p-5">
                <AdminAvatar :seed="item.fields.email || item.fields.telegram || item.fields.phone || item.fields.name || String(index)" class="max-sm:size-6"/>
                <div class="min-w-0 flex-1 space-y-2">
                    <header class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <strong class="font-semibold">{{ item.fields.name || 'Unnamed contact' }}</strong>
                        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                            <span v-if="item.updates">Updates · {{ item.updates }}</span>
                            <time v-if="item.updatedAt" :datetime="item.updatedAt" class="tabular-nums">{{ new Date(item.updatedAt).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }) }}</time>
                            <span v-else>No date</span>
                        </div>
                    </header>
                    <p v-if="item.fields.message" class="max-w-3xl leading-6 whitespace-pre-wrap text-default/85">{{ item.fields.message }}</p>
                    <div class="flex flex-wrap gap-x-5">
                        <template v-for="contact in contacts" :key="contact.key">
                            <AdminCopy v-if="item.fields[contact.key]" :value="item.fields[contact.key]!" :label="`Copy ${contact.label}`" class="text-xs">
                                <NuxtIcon :name="contact.icon" class="size-4 shrink-0 text-primary"/>
                                <span class="text-left">{{ item.fields[contact.key] }}</span>
                            </AdminCopy>
                        </template>
                        <span v-if="!contacts.some(contact => item.fields[contact.key])" class="text-xs text-muted">No contact details</span>
                    </div>
                    <AdminRequestStage v-if="item.card" :card="item.card" @refresh="refresh()"/>
                    <p v-else-if="data?.workflow === 'ready'" class="text-xs text-muted">Syncing with Flow…</p>
                </div>
            </article>
        </div>
    </AdminList>
</template>
