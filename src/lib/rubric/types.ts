export type BloomLevel =
  | "remember"
  | "understand"
  | "apply"
  | "analyze"
  | "evaluate"
  | "create"

// -1 = ungraded (never asked), 0 = weak, 0.5 = in progress, 1 = strong
export type ChecklistStatus = -1 | 0 | 0.5 | 1

export type MasteryCategory = "strong" | "in-progress" | "weak" | "needs-review" | "ungraded"

export function statusToMastery(status: ChecklistStatus, needsReview: boolean): MasteryCategory {
  if (needsReview) return "needs-review"
  if (status === -1) return "ungraded"
  if (status === 1) return "strong"
  if (status === 0.5) return "in-progress"
  return "weak"
}

export interface ChecklistItem {
  id: string
  concept: string
  claim: string
  claims: string[]
  bloomLevel: BloomLevel
  source: string | null
  status: ChecklistStatus
  needsReview: boolean
  hintsUsed: number
}

export interface RubricResult {
  tier: 1 | 2 | 3
  items: ChecklistItem[]
}
