export type MasteryLevel = "strong" | "in-progress" | "weak" | "needs-review" | "ungraded"

export type ClaimResult = {
  claim: string
  met: boolean
}

export type Concept = {
  id: string
  name: string
  claim: string
  claims: string[] // raw boolean sub-claims from rubric
  chapter: string // source file or bloom level
  masteryLevel: MasteryLevel
  reasoning: string
  sourceReference?: string
  claimResults?: ClaimResult[] // populated after grading
}

export type TranscriptMessage = {
  role: "ai" | "student" | "system"
  content: string
  timestamp: number
}

export type SessionSummary = {
  id: string
  topic: string
  date: string
  duration: number
  conceptsAssessed: number
  strongCount: number
  inProgressCount: number
  weakCount: number
  needsReviewCount: number
  ungradedCount: number
}

export type SessionDetail = SessionSummary & {
  concepts: Concept[]
  transcript: TranscriptMessage[]
}

export type UploadedFile = {
  name: string
  type: "pptx" | "docx" | "rubric"
  size: number
}
