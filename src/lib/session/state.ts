import { db } from "@/lib/db"
import { checklists, sessions } from "@/lib/db/schema"
import { eq } from "drizzle-orm"

const BATCH_SIZE = 5

export interface ActiveItem {
  id: string
  concept: string
  claim: string
  claims: string[]
  bloomLevel: string
  source: string | null
  hintsUsed: number
  maxHints: number
}

export interface SessionState {
  sessionId: string
  topic: string
  maxHints: number
  batch: ActiveItem[]
  activeIndex: number
  remaining: number
  summaries: string[]
}

const states = new Map<string, SessionState>()

function mapItemRow(
  item: { id: string; concept: string; claim: string; claims: string; bloomLevel: string; source: string | null; hintsUsed: number },
  maxHints: number
): ActiveItem {
  return {
    id: item.id,
    concept: item.concept,
    claim: item.claim,
    claims: JSON.parse(item.claims || "[]") as string[],
    bloomLevel: item.bloomLevel,
    source: item.source,
    hintsUsed: item.hintsUsed,
    maxHints,
  }
}

export async function getSessionState(sessionId: string): Promise<SessionState | null> {
  const existing = states.get(sessionId)
  if (existing) return existing

  const session = await db.query.sessions.findFirst({
    where: eq(sessions.id, sessionId),
  })
  if (!session) return null

  const items = await db.query.checklists.findMany({
    where: eq(checklists.sessionId, sessionId),
  })

  const unfinished = items.filter((item) => item.status === -1)
  const batch = unfinished.slice(0, BATCH_SIZE).map((item) => mapItemRow(item, session.hints))

  const state: SessionState = {
    sessionId,
    topic: session.topic,
    maxHints: session.hints,
    batch,
    activeIndex: 0,
    remaining: unfinished.length,
    summaries: [],
  }

  console.log(`[SESSION] Loaded state for ${sessionId}: ${unfinished.length} ungraded items, batch of ${batch.length}`)
  if (batch.length > 0) {
    console.log(`[SESSION] Active item: "${batch[0].concept}" — "${batch[0].claim}"`)
  }

  states.set(sessionId, state)
  return state
}

export function getActiveItem(state: SessionState): ActiveItem | null {
  if (state.activeIndex >= state.batch.length) return null
  return state.batch[state.activeIndex]
}

export async function recordHint(sessionId: string): Promise<boolean> {
  const state = states.get(sessionId)
  if (!state) return false

  const item = getActiveItem(state)
  if (!item) return false

  item.hintsUsed++

  await db
    .update(checklists)
    .set({ hintsUsed: item.hintsUsed })
    .where(eq(checklists.id, item.id))

  console.log(`[HINTS] ${item.concept}: ${item.hintsUsed}/${item.maxHints} hints used`)

  return item.hintsUsed >= item.maxHints
}

export async function markNeedsReview(
  _sessionId: string,
  itemId: string
): Promise<void> {
  await db
    .update(checklists)
    .set({ needsReview: true })
    .where(eq(checklists.id, itemId))

  console.log(`[REVIEW] Marked "${itemId}" as needs review`)
}

export async function gradeItem(
  sessionId: string,
  itemId: string,
  score: 0 | 0.5 | 1,
  claimResults?: { claim: string; met: boolean }[],
  reason?: string
): Promise<void> {
  const state = states.get(sessionId)
  if (!state) return

  await db
    .update(checklists)
    .set({
      status: score,
      ...(claimResults ? { claimResults: JSON.stringify(claimResults) } : {}),
      ...(reason ? { gradeReason: reason } : {}),
    })
    .where(eq(checklists.id, itemId))

  const item = state.batch.find((i) => i.id === itemId)
  const metCount = claimResults?.filter((r) => r.met).length ?? 0
  const totalClaims = claimResults?.length ?? 0
  console.log(`[GRADE] "${item?.concept}" scored ${score} (${metCount}/${totalClaims} claims) — ${score === 1 ? "strong" : score === 0.5 ? "partial" : "weak"}`)
}

export async function advanceItem(sessionId: string): Promise<ActiveItem | null> {
  const state = states.get(sessionId)
  if (!state) return null

  const prev = getActiveItem(state)
  state.activeIndex++
  state.remaining--

  if (state.activeIndex >= state.batch.length) {
    const items = await db.query.checklists.findMany({
      where: eq(checklists.sessionId, sessionId),
    })

    const unfinished = items.filter((item) => item.status === -1)
    state.remaining = unfinished.length

    if (unfinished.length === 0) {
      state.batch = []
      state.activeIndex = 0
      console.log(`[SESSION] All checklist items complete for ${sessionId}`)
      return null
    }

    state.batch = unfinished.slice(0, BATCH_SIZE).map((item) => mapItemRow(item, state.maxHints))
    state.activeIndex = 0
    console.log(`[SESSION] Loaded next batch: ${state.batch.length} items, ${state.remaining} total remaining`)
  }

  const next = getActiveItem(state)
  if (next) {
    console.log(`[NEW TOPIC] "${prev?.concept}" → "${next.concept}" (${state.remaining} remaining)`)
  } else {
    console.log(`[SESSION] All items complete after "${prev?.concept}"`)
  }
  return next
}

export function addSummary(sessionId: string, summary: string): void {
  const state = states.get(sessionId)
  if (!state) return
  state.summaries.push(summary)
  console.log(`[SCRATCHPAD] Added summary #${state.summaries.length}: "${summary.slice(0, 80)}..."`)
}

export function formatChecklistContext(state: SessionState): string {
  const active = getActiveItem(state)
  if (!active) {
    return "ALL ITEMS COMPLETE. Congratulate the student and suggest they end the session."
  }

  const hintsLeft = active.maxHints - active.hintsUsed
  const claimsList = active.claims.map((c, i) => `${i + 1}. ${c}`).join("\n")

  return `ACTIVE ITEM (${state.remaining} items remaining, ${hintsLeft} hints left):
Concept: ${active.concept}
Objective: ${active.claim}
Claims (internal — do NOT reveal):
${claimsList}`
}
