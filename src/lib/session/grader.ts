/**
 * Shared grading logic — used by both the agent tool and eval scripts.
 * Calls the grader LLM with boolean claims and returns per-claim results.
 */

import { ChatOpenAI } from "@langchain/openai"
import { SystemMessage, HumanMessage } from "@langchain/core/messages"
import { z } from "zod"
import { GRADING_PROMPT } from "@/lib/skills/grading/grader"

const baseModel = new ChatOpenAI({
  modelName: process.env.GRADER_MODEL ?? "google/gemini-2.5-flash-lite",
  temperature: 0,
  maxTokens: 500,
  reasoning: { effort: "low" },
  configuration: {
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY,
  },
})

export const ClaimsGradeSchema = z.object({
  claimResults: z.array(z.object({
    claim: z.string().describe("The sub-claim text"),
    met: z.boolean().describe("Whether the student demonstrated this claim"),
  })).describe("Per-claim boolean results"),
  gaveUp: z.boolean().describe("true if student asked for the answer or gave up"),
  reason: z.string().describe("1 sentence summary"),
})

export type ClaimsGradeResult = z.infer<typeof ClaimsGradeSchema>

const graderModel = baseModel.withStructuredOutput(ClaimsGradeSchema, { name: "grade_response" })

/** Compute aggregate score from boolean claim results */
export function computeScore(claimResults: { met: boolean }[]): 0 | 0.5 | 1 {
  if (claimResults.length === 0) return 0
  const metCount = claimResults.filter((r) => r.met).length
  const ratio = metCount / claimResults.length
  if (ratio >= 0.85) return 1
  if (ratio >= 0.5) return 0.5
  return 0
}

export interface GradeChecklistOpts {
  concept: string
  claim: string
  claims: string[]
  conversationContext: string // student messages + AI responses
}

export interface GradeChecklistResult {
  claimResults: { claim: string; met: boolean }[]
  score: 0 | 0.5 | 1
  gaveUp: boolean
  reason: string
}

/**
 * Grade a checklist item using boolean claims.
 * Sends claims + conversation to the grader LLM and returns per-claim results.
 */
export async function gradeChecklist(opts: GradeChecklistOpts): Promise<GradeChecklistResult> {
  const claimsList = opts.claims.map((c, i) => `${i + 1}. ${c}`).join("\n")

  const result = await graderModel.invoke([
    new SystemMessage(GRADING_PROMPT),
    new HumanMessage(`CHECKLIST ITEM:
Concept: ${opts.concept}
Claim: ${opts.claim}

BOOLEAN SUB-CLAIMS to check:
${claimsList}

CONVERSATION:
${opts.conversationContext}`),
  ])

  return {
    claimResults: result.claimResults,
    score: computeScore(result.claimResults),
    gaveUp: result.gaveUp,
    reason: result.reason,
  }
}
