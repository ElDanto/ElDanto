export const stages = ['queue', 'processing', 'accepted', 'rejected'] as const
export type RequestStage = typeof stages[number]

export interface RequestCard {
    id: string
    version: number
    stage: RequestStage
}

export interface BoardCard extends RequestCard {
    placement: string
}

export interface BoardItem {
    card: BoardCard
    fields: { name?: string, phone?: string, email?: string, telegram?: string, message?: string }
    updates: number
    updatedAt?: string
}

export const transitions: Record<RequestStage, RequestStage[]> = {
    queue: ['processing'], processing: ['accepted', 'rejected'], accepted: [], rejected: [],
}
