import { NextResponse } from "next/server"
import {
  getSessionState,
  getActiveItem,
  gradeItem,
  advanceItem,
  markNeedsReview,
} from "@/lib/session/state"
import { gradeChecklist } from "@/lib/session/grader"

export async function POST(req: Request) {
  try {
    const { sessionId, itemId, studentMessage, aiResponse, hintsExhausted } = await req.json()

    if (!sessionId || !itemId) {
      return NextResponse.json(
        { error: "Missing sessionId or itemId" },
        { status: 400 }
      )
    }

    const state = await getSessionState(sessionId)
    if (!state) {
      return NextResponse.json({ action: "skip", score: null })
    }

    const active = getActiveItem(state)
    if (!active || active.id !== itemId) {
      console.log(`[GRADER] Item ${itemId} is not the active item, skipping`)
      return NextResponse.json({ action: "skip", score: null })
    }

    console.log(`[GRADER] Evaluating "${active.concept}" (${active.claims.length} claims) — hints: ${active.hintsUsed}/${active.maxHints}, exhausted: ${hintsExhausted}`)

    const result = await gradeChecklist({
      concept: active.concept,
      claim: active.claim,
      claims: active.claims,
      conversationContext: `STUDENT SAID: "${studentMessage}"\n\nAI TUTOR RESPONDED: "${aiResponse}"`,
    })

    const metCount = result.claimResults.filter((r) => r.met).length
    console.log(`[GRADER] Score: ${result.score} (${metCount}/${result.claimResults.length} claims met) | gaveUp: ${result.gaveUp} | ${result.reason}`)

    // Path 1: Student gave up
    if (result.gaveUp) {
      await markNeedsReview(sessionId, itemId)
      await gradeItem(sessionId, itemId, result.score, result.claimResults, result.reason)
      await advanceItem(sessionId)
      console.log(`[GRADER] → NEEDS_REVIEW: student gave up, advancing`)
      return NextResponse.json({ action: "needs_review", ...result })
    }

    // Path 2: Student mastered it
    if (result.score === 1) {
      await gradeItem(sessionId, itemId, 1, result.claimResults, result.reason)
      await advanceItem(sessionId)
      console.log(`[GRADER] → PASS: student mastered it, advancing`)
      return NextResponse.json({ action: "pass", ...result })
    }

    // Path 3: Hints exhausted
    if (hintsExhausted) {
      await gradeItem(sessionId, itemId, result.score, result.claimResults, result.reason)
      await advanceItem(sessionId)
      console.log(`[GRADER] → MOVE_ON: hints exhausted, scored ${result.score}, advancing`)
      return NextResponse.json({ action: "move_on", ...result })
    }

    // Path 4: Hints remaining, keep probing
    console.log(`[GRADER] → PROBE: score ${result.score} but hints remaining, continuing`)
    return NextResponse.json({ action: "probe", ...result })
  } catch (err) {
    console.error("[GRADER] Error:", err)
    return NextResponse.json({ action: "error", score: null })
  }
}
