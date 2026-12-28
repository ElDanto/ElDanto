export const stages = ['queue', 'processing', 'accepted', 'rejected'] as const
export type RequestStage = typeof stages[number]

export interface RequestCard {
    id: string
    version: number
    stage: RequestStage
}
