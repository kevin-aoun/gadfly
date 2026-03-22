import { db } from "@/lib/db"
import { sessions, checklists, transcripts } from "@/lib/db/schema"
import { eq, desc } from "drizzle-orm"
import { statusToMastery } from "@/lib/rubric/types"
import type { MasteryLevel, Concept, TranscriptMessage, SessionDetail, SessionSummary } from "@/lib/types"
import type { ChecklistStatus } from "@/lib/rubric/types"

function mapChecklist(item: {
  id: string
  concept: string
  claim: string
  claims: string
  bloomLevel: string
  source: string | null
  status: number
  needsReview: boolean
  hintsUsed: number
  claimResults: string | null
  gradeReason: string | null
}): Concept {
  const mastery = statusToMastery(item.status as ChecklistStatus, item.needsReview)

  // Parse raw claims array from rubric
  let claims: string[] = []
  try {
    claims = JSON.parse(item.claims)
  } catch {
    // ignore malformed JSON
  }

  // Parse per-claim boolean results from DB JSON (populated after grading)
  let claimResults: { claim: string; met: boolean }[] | undefined
  if (item.claimResults) {
    try {
      claimResults = JSON.parse(item.claimResults)
    } catch {
      // ignore malformed JSON
    }
  }

  return {
    id: item.id,
    name: item.concept,
    claim: item.claim,
    claims,
    chapter: item.source || item.bloomLevel,
    masteryLevel: mastery,
    reasoning: item.gradeReason
      ?? (mastery === "strong"
        ? "Student demonstrated understanding"
        : mastery === "in-progress"
          ? "Partially correct — some gaps remain"
          : mastery === "weak"
            ? "Student struggled with this concept"
            : mastery === "needs-review"
              ? "Student asked for the answer — review recommended"
              : "Not assessed during this session"),
    sourceReference: item.source || undefined,
    claimResults,
  }
}

export async function getSessionDetail(sessionId: string): Promise<SessionDetail | null> {
  const session = await db.query.sessions.findFirst({
    where: eq(sessions.id, sessionId),
  })
  if (!session) return null

  const items = await db.query.checklists.findMany({
    where: eq(checklists.sessionId, sessionId),
  })

  const msgs = await db.query.transcripts.findMany({
    where: eq(transcripts.sessionId, sessionId),
  })

  const concepts = items.map(mapChecklist)

  const startMs = session.startedAt?.getTime() ?? Date.now()
  const endMs = session.endedAt?.getTime() ?? Date.now()
  const durationMin = Math.round((endMs - startMs) / 60000)

  const graded = concepts.filter((c) => c.masteryLevel !== "ungraded")

  return {
    id: session.id,
    topic: session.topic,
    date: session.startedAt
      ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(session.startedAt)
      : "Unknown",
    duration: durationMin,
    conceptsAssessed: graded.length,
    strongCount: concepts.filter((c) => c.masteryLevel === "strong").length,
    inProgressCount: concepts.filter((c) => c.masteryLevel === "in-progress").length,
    weakCount: concepts.filter((c) => c.masteryLevel === "weak").length,
    needsReviewCount: concepts.filter((c) => c.masteryLevel === "needs-review").length,
    ungradedCount: concepts.filter((c) => c.masteryLevel === "ungraded").length,
    concepts,
    transcript: msgs.map((m) => ({
      role: m.role as "ai" | "student" | "system",
      content: m.content,
      timestamp: m.timestamp?.getTime() ?? 0,
    })),
  }
}

export async function getAllSessions(): Promise<SessionSummary[]> {
  const allSessions = await db.query.sessions.findMany({
    orderBy: desc(sessions.startedAt),
  })

  const results: SessionSummary[] = []

  for (const session of allSessions) {
    const items = await db.query.checklists.findMany({
      where: eq(checklists.sessionId, session.id),
    })

    const concepts = items.map(mapChecklist)
    const graded = concepts.filter((c) => c.masteryLevel !== "ungraded")

    const startMs = session.startedAt?.getTime() ?? Date.now()
    const endMs = session.endedAt?.getTime() ?? Date.now()

    results.push({
      id: session.id,
      topic: session.topic,
      date: session.startedAt
        ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(session.startedAt)
        : "Unknown",
      duration: Math.round((endMs - startMs) / 60000),
      conceptsAssessed: graded.length,
      strongCount: concepts.filter((c) => c.masteryLevel === "strong").length,
      inProgressCount: concepts.filter((c) => c.masteryLevel === "in-progress").length,
      weakCount: concepts.filter((c) => c.masteryLevel === "weak").length,
      needsReviewCount: concepts.filter((c) => c.masteryLevel === "needs-review").length,
      ungradedCount: concepts.filter((c) => c.masteryLevel === "ungraded").length,
    })
  }

  return results
}
