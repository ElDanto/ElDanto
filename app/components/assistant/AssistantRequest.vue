<script setup lang="ts">
    import type { JsonObject } from '~/lib/json'
    import { useAssistantStore, type AssistantRequest } from '~/stores/assistant'

    const props = defineProps<{
        input?: unknown
        output?: unknown
        loading?: boolean
        status?: string
    }>()

    const { t } = useI18n()
    const assistantStore = useAssistantStore()

    const result = computed<AssistantRequest | undefined>(() => props.loading ? undefined : assistantStore.parse<AssistantRequest>(props.output))
    const answer = computed<JsonObject>(() => {
        const fields = result.value?.fields ?? {}
        const phone = fields.phone ?? ''
        const telegram = (fields.telegram ?? '').replace(/^@/, '')
        return {
            name: fields.name,
            email: fields.email ? { $link: fields.email, to: `mailto:${fields.email}` } : undefined,
            phone: phone ? { $link: phone, to: `tel:${/^\d+$/.test(phone) ? `+${phone}` : phone.replace(/[^\d+]/g, '')}` } : undefined,
            telegram: telegram ? { $link: `@${telegram}`, to: `https://t.me/${telegram}` } : undefined,
            message: fields.message,
        }
    })
</script>

<template>
    <AssistantShell :loading="props.loading" :status="props.status" path="/contact" method="POST" :code="result?.created ? '201 Created' : '200 OK'">
        <template v-if="result?.fields">
            <CommonJson :data="answer" data-cut="br"/>
            <p class="text-dimmed">{{ answer.email || answer.phone || answer.telegram ? t('ai.blocks.request_hint') : t('ai.blocks.request_no_contacts') }}</p>
        </template>
    </AssistantShell>
</template>
