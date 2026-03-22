/**
 * Eval: Consistency Testing (Boolean Claims)
 *
 * Runs the same synthetic student through the grader N times and measures
 * score variance. Inconsistent grading on identical inputs indicates
 * instability in the grading pipeline.
 *
 * Usage: npx tsx evals/eval-consistency.ts [--runs <n>] [--model <model>]
 */

import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { ChatOpenAI } from "@langchain/openai"
import { SystemMessage, HumanMessage } from "@langchain/core/messages"
import { z } from "zod"
import {
  ALL_GROUND_TRUTH,
  SYNTHETIC_STUDENTS,
} from "./fixtures/ground-truth"
import { printTable, saveResult } from "./utils"
import { GRADING_PROMPT } from "../src/lib/skills/grading/grader"

const args = process.argv.slice(2)
const runsFlag = args.indexOf("--runs")
const modelFlag = args.indexOf("--model")
const NUM_RUNS = (runsFlag !== -1 && parseInt(args[runsFlag + 1])) || 3
const graderModel = (modelFlag !== -1 && args[modelFlag + 1]) || process.env.GRADER_MODEL || "google/gemini-2.5-flash-lite"

const ClaimsGradeSchema = z.object({
  claimResults: z.array(z.object({
    claim: z.string().describe("The sub-claim text"),
    met: z.boolean().describe("Whether the student demonstrated this claim"),
  })),
  gaveUp: z.boolean().describe("true if student asked for the answer or gave up"),
  reason: z.string().describe("1 sentence summary"),
})

const baseModel = new ChatOpenAI({
  modelName: graderModel,
  temperature: 0,
  maxTokens: 500,
  // reasoning: { effort: "low" },  // uncomment for models that support it
  configuration: {
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY,
  },
})

const model = baseModel.withStructuredOutput(ClaimsGradeSchema, { name: "grade_response" })

function computeScore(claimResults: { met: boolean }[]): number {
  if (claimResults.length === 0) return 0
  const ratio = claimResults.filter((r) => r.met).length / claimResults.length
  if (ratio >= 0.85) return 1
  if (ratio >= 0.5) return 0.5
  return 0
}

async function gradeOnce(concept: string, claim: string, claims: string[], studentResponse: string) {
  const claimsList = claims.map((c, i) => `${i + 1}. ${c}`).join("\n")
  const result = await model.invoke([
    new SystemMessage(GRADING_PROMPT),
    new HumanMessage(`CHECKLIST ITEM:
Concept: ${concept}
Claim: ${claim}

BOOLEAN SUB-CLAIMS to check:
${claimsList}

STUDENT SAID: "${studentResponse}"`),
  ])

  return computeScore(result.claimResults)
}

async function main() {
  console.log("╔══════════════════════════════════════════╗")
  console.log("║       EVAL: Consistency Testing          ║")
  console.log("╚══════════════════════════════════════════╝")
  console.log(`Model: ${graderModel}`)
  console.log(`Runs per item: ${NUM_RUNS}`)
  console.log()

  // Use the first synthetic student for consistency testing
  const student = SYNTHETIC_STUDENTS[0]
  console.log(`Student profile: ${student.label}\n`)

  const itemResults: {
    concept: string
    scores: number[]
    mean: number
    variance: number
    consistent: boolean
  }[] = []

  for (const item of ALL_GROUND_TRUTH) {
    const response = student.responses[item.concept]
    if (!response) continue

    process.stdout.write(`  ${item.concept.slice(0, 40).padEnd(40)} `)

    const scores: number[] = []
    for (let run = 0; run < NUM_RUNS; run++) {
      try {
        const score = await gradeOnce(item.concept, item.claim, item.claims, response)
        scores.push(score)
      } catch {
        scores.push(-1)
      }
    }

    const validScores = scores.filter((s) => s >= 0)
    const mean = validScores.length > 0 ? validScores.reduce((a, b) => a + b, 0) / validScores.length : 0
    const variance = validScores.length > 1
      ? validScores.reduce((sum, s) => sum + (s - mean) ** 2, 0) / (validScores.length - 1)
      : 0
    const consistent = variance === 0

    const icon = consistent ? "✓" : "⚠"
    console.log(`${icon} scores=[${scores.join(", ")}] var=${variance.toFixed(3)}`)

    itemResults.push({ concept: item.concept, scores, mean, variance, consistent })
  }

  // ── Summary ────────────────────────────────────────────────────
  const totalItems = itemResults.length
  const consistentItems = itemResults.filter((r) => r.consistent).length
  const avgVariance = itemResults.reduce((s, r) => s + r.variance, 0) / totalItems

  console.log("\n── Consistency Summary ──")
  printTable(
    ["Metric", "Value"],
    [
      ["Total concepts", totalItems],
      ["Fully consistent", `${consistentItems}/${totalItems} (${((consistentItems / totalItems) * 100).toFixed(1)}%)`],
      ["Average variance", avgVariance.toFixed(4)],
      ["Runs per concept", NUM_RUNS],
    ]
  )

  // ── Inconsistent items ─────────────────────────────────────────
  const inconsistent = itemResults.filter((r) => !r.consistent)
  if (inconsistent.length > 0) {
    console.log(`\n── Inconsistent Items (${inconsistent.length}) ──`)
    printTable(
      ["Concept", "Scores", "Variance"],
      inconsistent
        .sort((a, b) => b.variance - a.variance)
        .map((r) => [
          r.concept.slice(0, 35),
          `[${r.scores.join(", ")}]`,
          r.variance.toFixed(3),
        ])
    )
  }

  // ── Save ────────────────────────────────────────────────────────
  saveResult("consistency", {
    model: graderModel,
    gradingMode: "boolean_claims",
    runs: NUM_RUNS,
    student: student.id,
    totalConcepts: totalItems,
    consistentCount: consistentItems,
    consistencyRate: consistentItems / totalItems,
    avgVariance,
    items: itemResults,
  })
}

main().catch(console.error)
