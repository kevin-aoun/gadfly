/**
 * Shared grading prompt — used by both agent tools and evals.
 * Prompts are stored as .md files in this directory.
 * Any changes should be logged in docs/eval-changelog.md.
 *
 * v0: Minimal (compare + score)
 * v1: Added role, scoring criteria, "be generous"
 * v2: Tightened criteria — "explain the SPECIFIC mechanism"
 * v3: v2 + few-shot examples showing correct scoring decisions
 * v4: Boolean sub-claims approach — per-claim true/false evaluation
 */

import { loadSkill } from ".."

export const GRADING_PROMPT_V0 = loadSkill("grading/grader-v0")
export const GRADING_PROMPT_V1 = loadSkill("grading/grader-v1")
export const GRADING_PROMPT_V2 = loadSkill("grading/grader-v2")
export const GRADING_PROMPT_V3 = loadSkill("grading/grader-v3")
export const GRADING_PROMPT_V4 = loadSkill("grading/grader-v4")

// Active prompt — v4 won the eval (90.3% per-claim accuracy with gemini-2.5-flash-lite)
export const GRADING_PROMPT = GRADING_PROMPT_V4
