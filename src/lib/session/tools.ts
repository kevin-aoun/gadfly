/**
 * Agent tools for the Socratic tutor ReAct agent.
 *
 * give_hint — track hint usage (called each time agent hints)
 * grade_checklist — grade the current item and advance (called at decision points)
 */

import { tool } from "@langchain/core/tools"
import { z } from "zod"
import {
  getSessionState,
  getActiveItem,
  recordHint,
  gradeItem,
  advanceItem,
  markNeedsReview,
  addSummary,
} from "./state"
import { gradeChecklist } from "./grader"
import { saveSystemEvent } from "./transcript"

/**
 * give_hint — Decrements hint counter, returns remaining hints.
 * The agent calls this EACH TIME it provides a hint to the student.
 * The agent crafts the actual hint text — this tool only tracks usage.
 */
export const giveHintTool = tool(
  async ({ sessionId }) => {
    const exhausted = await recordHint(sessionId)
    const state = await getSessionState(sessionId)
    const item = state ? getActiveItem(state) : null
    const remaining = item ? item.maxHints - item.hintsUsed : 0

    console.log(`[HINT] "${item?.concept}" — ${remaining} hints left${exhausted ? " (EXHAUSTED)" : ""}`)

    // Persist hint event to transcript
    await saveSystemEvent(sessionId, "hint", {
      concept: item?.concept ?? null,
      hintsUsed: item?.hintsUsed ?? 0,
      hintsRemaining: remaining,
      exhausted,
    })

    return JSON.stringify({
      hintsRemaining: remaining,
      exhausted,
      concept: item?.concept ?? null,
    })
  },
  {
    name: "give_hint",
    description:
      "Record that you gave a hint to the student. Call this EACH TIME you provide a hint, rephrase, analogy, or leading question. Do NOT call this on your first question about a topic — only after the student has attempted an answer and is struggling. Returns remaining hint count and whether hints are now exhausted. When exhausted=true, you MUST immediately explain the answer and call grade_checklist — do NOT ask another question.",
    schema: z.object({
      sessionId: z.string().describe("The session ID"),
    }),
  }
)

/**
 * grade_checklist — Grade the current item and advance to the next one.
 * Called ONLY at decision points:
 *   - Student demonstrated strong understanding (mastered)
 *   - Student gave up or asked for the answer (gave_up)
 *   - All hints have been exhausted (hints_exhausted)
 */
export const gradeChecklistTool = tool(
  async ({ sessionId, itemId, conversationHistory, conversationSummary, reason }) => {
    const state = await getSessionState(sessionId)
    if (!state) {
      return JSON.stringify({ error: "Session not found" })
    }

    const active = getActiveItem(state)
    if (!active || active.id !== itemId) {
      return JSON.stringify({ error: "Item is not the active item" })
    }

    // Grade via the shared grader function — agent supplies the conversation
    const result = await gradeChecklist({
      concept: active.concept,
      claim: active.claim,
      claims: active.claims,
      conversationContext: conversationHistory,
    })

    const metCount = result.claimResults.filter((r) => r.met).length
    console.log(`[GRADING] "${active.concept}" → ${result.score} (${metCount}/${result.claimResults.length} claims) | reason: ${reason} | ${result.reason}`)

    // Write grade + claim results to DB
    if (result.gaveUp || reason === "gave_up") {
      await markNeedsReview(sessionId, itemId)
    }
    await gradeItem(sessionId, itemId, result.score, result.claimResults, result.reason)

    // Persist grading event to transcript
    const scoreLabel = result.score === 1 ? "strong" : result.score === 0.5 ? "partial" : "weak"
    await saveSystemEvent(sessionId, "grade", {
      concept: active.concept,
      score: result.score,
      scoreLabel,
      claimsMet: metCount,
      claimsTotal: result.claimResults.length,
      claimResults: result.claimResults,
      reason,
      graderReason: result.reason,
    })

    // Add scratchpad summary
    addSummary(sessionId, `[${active.concept}] Score: ${result.score} (${metCount}/${result.claimResults.length} claims). ${conversationSummary}`)

    // Advance to next item
    const nextItem = await advanceItem(sessionId)

    // Persist topic transition event
    if (nextItem) {
      // Refresh state to get accurate remaining count after grading
      const updatedState = await getSessionState(sessionId)
      const remaining = updatedState ? updatedState.remaining : 0
      await saveSystemEvent(sessionId, "topic_change", {
        from: active.concept,
        to: nextItem.concept,
        remaining,
      })
    } else {
      await saveSystemEvent(sessionId, "session_complete", {
        lastConcept: active.concept,
      })
    }

    return JSON.stringify({
      score: result.score,
      claimResults: result.claimResults,
      reason: result.reason,
      nextItem: nextItem
        ? { id: nextItem.id, concept: nextItem.concept, claim: nextItem.claim }
        : null,
      allComplete: !nextItem,
    })
  },
  {
    name: "grade_checklist",
    description:
      "Grade the current checklist item and advance to the next one. Call ONLY when: (1) student demonstrated strong understanding, (2) student gave up or asked for the answer, or (3) all hints have been exhausted. You MUST include the full conversation about this topic in conversationHistory — include every student and tutor message from when you first asked about this concept until now. Returns the grade, per-claim results, and the next item to question about.",
    schema: z.object({
      sessionId: z.string().describe("The session ID"),
      itemId: z.string().describe("The current checklist item ID"),
      conversationHistory: z
        .string()
        .describe("The FULL conversation about this specific topic, from your first question about it to the student's last response. Format each turn as 'STUDENT: ...' or 'TUTOR: ...'"),
      conversationSummary: z
        .string()
        .describe("Brief 1-2 sentence summary of how the student performed on this item"),
      reason: z
        .enum(["mastered", "gave_up", "hints_exhausted"])
        .describe("Why grading is triggered"),
    }),
  }
)
