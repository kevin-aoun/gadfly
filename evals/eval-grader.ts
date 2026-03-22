/**
 * Eval: Grader Accuracy
 *
 * Two evaluation modes:
 * - v1/v2/v3 (score-based): model gets `claim` (singular), outputs score 0/0.5/1.
 *   Compared against expectedScore from ground truth.
 * - v4 (subclaims): model gets `claims` (plural), outputs per-claim booleans.
 *   Compared per-claim against expectedClaims from ground truth.
 *
 * Usage: npx tsx evals/eval-grader.ts [--model <model>] [--prompt <v1|v2|v3|v4>]
 */

import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { ChatOpenAI } from "@langchain/openai"
import { SystemMessage, HumanMessage } from "@langchain/core/messages"
import { z } from "zod"
import {
  ALL_GROUND_TRUTH,
  SYNTHETIC_STUDENTS,
  type GroundTruthItem,
  type SyntheticStudent,
} from "./fixtures/ground-truth"
import { printTable, saveResult } from "./utils"
import {
  GRADING_PROMPT_V1,
  GRADING_PROMPT_V2,
  GRADING_PROMPT_V3,
  GRADING_PROMPT_V4,
} from "../src/lib/skills/grading/grader"

// ── CLI args ──────────────────────────────────────────────────────────
const args = process.argv.slice(2)
const modelFlag = args.indexOf("--model")
const promptFlag = args.indexOf("--prompt")
const graderModel = (modelFlag !== -1 && args[modelFlag + 1]) || process.env.GRADER_MODEL || "google/gemini-2.5-flash-lite"
const promptVersion = (promptFlag !== -1 && args[promptFlag + 1]) || "v4"

const PROMPTS: Record<string, string> = {
  v1: GRADING_PROMPT_V1,
  v2: GRADING_PROMPT_V2,
  v3: GRADING_PROMPT_V3,
  v4: GRADING_PROMPT_V4,
}

const activePrompt = PROMPTS[promptVersion]
if (!activePrompt) {
  console.error(`Unknown prompt version: ${promptVersion}. Use v1, v2, v3, or v4.`)
  process.exit(1)
}

const isSubclaims = promptVersion === "v4"

// ── Schemas ───────────────────────────────────────────────────────────

// v1/v2/v3: model assigns a score directly
const ScoreGradeSchema = z.object({
  score: z.number().describe("0 = wrong, 0.5 = partial, 1 = strong"),
  gaveUp: z.boolean().describe("true if student asked for the answer or gave up"),
  reason: z.string().describe("1 sentence explanation"),
})

// v4: model checks each sub-claim individually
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
  configuration: {
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY,
  },
})

const scoreModel = baseModel.withStructuredOutput(ScoreGradeSchema, { name: "grade_response" })
const claimsModel = baseModel.withStructuredOutput(ClaimsGradeSchema, { name: "grade_response" })

// ── Score-based grading (v1/v2/v3) ───────────────────────────────────

function normalizeScore(raw: number): 0 | 0.5 | 1 {
  if (raw >= 0.85) return 1
  if (raw >= 0.4) return 0.5
  return 0
}

async function gradeScore(item: GroundTruthItem, studentResponse: string) {
  return scoreModel.invoke([
    new SystemMessage(activePrompt),
    new HumanMessage(`CHECKLIST ITEM:
Concept: ${item.concept}
Claim: ${item.claim}

STUDENT SAID: "${studentResponse}"`),
  ])
}

// ── Subclaims grading (v4) ───────────────────────────────────────────

async function gradeClaims(item: GroundTruthItem, studentResponse: string) {
  const claimsList = item.claims.map((c, i) => `${i + 1}. ${c}`).join("\n")
  return claimsModel.invoke([
    new SystemMessage(activePrompt),
    new HumanMessage(`CHECKLIST ITEM:
Concept: ${item.concept}
Claim: ${item.claim}

BOOLEAN SUB-CLAIMS to check:
${claimsList}

STUDENT SAID: "${studentResponse}"`),
  ])
}

// ── Helpers ───────────────────────────────────────────────────────────

function scoreLabel(score: number): string {
  if (score === 1) return "strong"
  if (score >= 0.5) return "partial"
  return "wrong"
}

// ── Main ──────────────────────────────────────────────────────────────

async function main() {
  console.log("╔══════════════════════════════════════════════════╗")
  console.log(`║  EVAL: Grader Accuracy — ${isSubclaims ? "Subclaims (v4)" : `Score-based (${promptVersion})`}`.padEnd(51) + "║")
  console.log("╚══════════════════════════════════════════════════╝")
  console.log(`Model: ${graderModel}`)
  console.log(`Prompt: ${promptVersion}`)
  console.log(`Mode: ${isSubclaims ? "per-claim boolean evaluation" : "direct score assignment (0/0.5/1)"}`)
  console.log(`Synthetic students: ${SYNTHETIC_STUDENTS.length}`)
  console.log(`Concepts: ${ALL_GROUND_TRUTH.length}`)
  console.log()

  if (isSubclaims) {
    await runSubclaimsEval()
  } else {
    await runScoreEval()
  }
}

// ══════════════════════════════════════════════════════════════════════
// Score-based eval (v1/v2/v3)
// ══════════════════════════════════════════════════════════════════════

async function runScoreEval() {
  const results: {
    student: string
    concept: string
    expectedScore: number
    actualScore: number
    gaveUp: boolean
    correct: boolean
    reason: string
  }[] = []

  for (const student of SYNTHETIC_STUDENTS) {
    console.log(`\nEvaluating: ${student.label}`)

    for (const item of ALL_GROUND_TRUTH) {
      const response = student.responses[item.concept]
      if (!response) continue
      const expected = student.expectedScore[item.concept]
      if (expected === undefined) continue

      process.stdout.write(`  ${item.concept.slice(0, 40).padEnd(40)} `)

      try {
        const result = await gradeScore(item, response)
        const actual = normalizeScore(result.score)
        const exactMatch = actual === expected
        const icon = exactMatch ? "✓" : "✗"
        console.log(`${icon} expected=${expected} actual=${actual} | ${result.reason.slice(0, 60)}`)

        results.push({
          student: student.id,
          concept: item.concept,
          expectedScore: expected,
          actualScore: actual,
          gaveUp: result.gaveUp ?? false,
          correct: exactMatch,
          reason: result.reason,
        })
      } catch (err) {
        console.log(`✗ ERROR: ${err instanceof Error ? err.message : err}`)
        results.push({
          student: student.id,
          concept: item.concept,
          expectedScore: expected,
          actualScore: -1,
          gaveUp: false,
          correct: false,
          reason: `Error: ${err}`,
        })
      }
    }
  }

  // ── Summary ────────────────────────────────────────────────────────
  const valid = results.filter((r) => r.actualScore >= 0)
  const exactCorrect = valid.filter((r) => r.correct).length

  console.log("\n── Overall Accuracy ──")
  printTable(
    ["Metric", "Value"],
    [
      ["Total evaluations", results.length],
      ["Exact match", `${exactCorrect}/${valid.length} (${((exactCorrect / valid.length) * 100).toFixed(1)}%)`],
      ["Errors", results.filter((r) => r.actualScore < 0).length],
    ]
  )

  // ── Per-student breakdown ──────────────────────────────────────────
  console.log("\n── Per-Student Accuracy ──")
  for (const student of SYNTHETIC_STUDENTS) {
    const sr = valid.filter((r) => r.student === student.id)
    const exact = sr.filter((r) => r.correct).length
    console.log(`  ${student.label}: ${exact}/${sr.length} exact (${((exact / sr.length) * 100).toFixed(1)}%)`)
  }

  // ── Confusion matrix ───────────────────────────────────────────────
  const categories = ["strong", "partial", "wrong"] as const
  const matrix: Record<string, Record<string, number>> = {}
  for (const exp of categories) {
    matrix[exp] = {}
    for (const act of categories) matrix[exp][act] = 0
  }
  for (const r of valid) {
    const expCat = scoreLabel(r.expectedScore)
    const actCat = scoreLabel(r.actualScore)
    if (matrix[expCat] && matrix[expCat][actCat] !== undefined) {
      matrix[expCat][actCat]++
    }
  }

  console.log("\n── Confusion Matrix (expected → actual) ──")
  printTable(
    ["Expected \\ Actual", "strong", "partial", "wrong"],
    categories.map((exp) => [exp, matrix[exp]["strong"], matrix[exp]["partial"], matrix[exp]["wrong"]])
  )

  // ── Gave-up detection ──────────────────────────────────────────────
  const gaveUpCases = valid.filter((r) => {
    const student = SYNTHETIC_STUDENTS.find((s) => s.id === r.student)
    return student?.knowledge[r.concept] === "gave_up"
  })
  if (gaveUpCases.length > 0) {
    const detected = gaveUpCases.filter((r) => r.gaveUp).length
    console.log(`\n── Gave-Up Detection ──`)
    console.log(`  Detected: ${detected}/${gaveUpCases.length} (${((detected / gaveUpCases.length) * 100).toFixed(1)}%)`)
  }

  // ── Misgraded items ────────────────────────────────────────────────
  const misgraded = valid.filter((r) => !r.correct)
  if (misgraded.length > 0) {
    console.log(`\n── Misgraded Items (${misgraded.length}) ──`)
    for (const r of misgraded) {
      console.log(`  ${r.student.padEnd(20)} | ${r.concept.slice(0, 30).padEnd(30)} | expected=${r.expectedScore} got=${r.actualScore} | ${r.reason.slice(0, 60)}`)
    }
  }

  // ── Save ───────────────────────────────────────────────────────────
  saveResult(`grader_${promptVersion}`, {
    model: graderModel,
    promptVersion,
    mode: "score",
    totalEvaluations: results.length,
    exactAccuracy: exactCorrect / valid.length,
    errors: results.filter((r) => r.actualScore < 0).length,
    confusionMatrix: matrix,
    perStudent: SYNTHETIC_STUDENTS.map((s) => {
      const sr = valid.filter((r) => r.student === s.id)
      return {
        id: s.id,
        label: s.label,
        exact: sr.filter((r) => r.correct).length,
        total: sr.length,
        accuracy: sr.filter((r) => r.correct).length / sr.length,
      }
    }),
    details: results,
  })
}

// ══════════════════════════════════════════════════════════════════════
// Subclaims eval (v4)
// ══════════════════════════════════════════════════════════════════════

async function runSubclaimsEval() {
  const results: {
    student: string
    concept: string
    claimsTotal: number
    claimsCorrect: number
    claimAccuracy: number
    perClaim: { claim: string; expected: boolean; actual: boolean; correct: boolean }[]
    gaveUp: boolean
    reason: string
  }[] = []

  for (const student of SYNTHETIC_STUDENTS) {
    console.log(`\nEvaluating: ${student.label}`)

    for (const item of ALL_GROUND_TRUTH) {
      const response = student.responses[item.concept]
      if (!response) continue
      const expectedBools = student.expectedClaims[item.concept]
      if (!expectedBools) continue

      process.stdout.write(`  ${item.concept.slice(0, 40).padEnd(40)} `)

      try {
        const result = await gradeClaims(item, response)

        // Match each claim result to ground truth by index
        const perClaim = item.claims.map((claimText, i) => {
          const actualResult = result.claimResults[i]
          const expected = expectedBools[i] ?? false
          const actual = actualResult?.met ?? false
          return {
            claim: claimText,
            expected,
            actual,
            correct: expected === actual,
          }
        })

        const claimsCorrect = perClaim.filter((c) => c.correct).length
        const claimsTotal = perClaim.length
        const accuracy = claimsTotal > 0 ? claimsCorrect / claimsTotal : 0

        const wrongClaims = perClaim.filter((c) => !c.correct)
        const icon = wrongClaims.length === 0 ? "✓" : "~"
        const wrongStr = wrongClaims.length > 0
          ? ` [wrong: ${wrongClaims.map((c) => `${c.expected ? "FN" : "FP"}@${item.claims.indexOf(c.claim) + 1}`).join(", ")}]`
          : ""
        console.log(`${icon} ${claimsCorrect}/${claimsTotal} claims correct${wrongStr}`)

        results.push({
          student: student.id,
          concept: item.concept,
          claimsTotal,
          claimsCorrect,
          claimAccuracy: accuracy,
          perClaim,
          gaveUp: result.gaveUp ?? false,
          reason: result.reason,
        })
      } catch (err) {
        console.log(`✗ ERROR: ${err instanceof Error ? err.message : err}`)
        results.push({
          student: student.id,
          concept: item.concept,
          claimsTotal: item.claims.length,
          claimsCorrect: 0,
          claimAccuracy: 0,
          perClaim: [],
          gaveUp: false,
          reason: `Error: ${err}`,
        })
      }
    }
  }

  // ── Summary ────────────────────────────────────────────────────────
  const totalClaims = results.reduce((sum, r) => sum + r.claimsTotal, 0)
  const correctClaims = results.reduce((sum, r) => sum + r.claimsCorrect, 0)
  const perfectItems = results.filter((r) => r.claimsCorrect === r.claimsTotal).length

  // Count false positives and false negatives
  let falsePositives = 0
  let falseNegatives = 0
  for (const r of results) {
    for (const c of r.perClaim) {
      if (!c.correct) {
        if (c.actual && !c.expected) falsePositives++
        if (!c.actual && c.expected) falseNegatives++
      }
    }
  }

  console.log("\n── Overall Accuracy ──")
  printTable(
    ["Metric", "Value"],
    [
      ["Total items", results.length],
      ["Total claims evaluated", totalClaims],
      ["Claims correct", `${correctClaims}/${totalClaims} (${((correctClaims / totalClaims) * 100).toFixed(1)}%)`],
      ["Perfect items (all claims correct)", `${perfectItems}/${results.length} (${((perfectItems / results.length) * 100).toFixed(1)}%)`],
      ["False positives (grader said met, actually not)", falsePositives],
      ["False negatives (grader said not met, actually met)", falseNegatives],
    ]
  )

  // ── Per-student breakdown ──────────────────────────────────────────
  console.log("\n── Per-Student Claim Accuracy ──")
  for (const student of SYNTHETIC_STUDENTS) {
    const sr = results.filter((r) => r.student === student.id)
    const tc = sr.reduce((s, r) => s + r.claimsTotal, 0)
    const cc = sr.reduce((s, r) => s + r.claimsCorrect, 0)
    const perfect = sr.filter((r) => r.claimsCorrect === r.claimsTotal).length
    console.log(`  ${student.label}:`)
    console.log(`    Claims: ${cc}/${tc} correct (${((cc / tc) * 100).toFixed(1)}%)`)
    console.log(`    Perfect items: ${perfect}/${sr.length} (${((perfect / sr.length) * 100).toFixed(1)}%)`)
  }

  // ── Gave-up detection ──────────────────────────────────────────────
  const gaveUpCases = results.filter((r) => {
    const student = SYNTHETIC_STUDENTS.find((s) => s.id === r.student)
    return student?.knowledge[r.concept] === "gave_up"
  })
  if (gaveUpCases.length > 0) {
    const detected = gaveUpCases.filter((r) => r.gaveUp).length
    console.log(`\n── Gave-Up Detection ──`)
    console.log(`  Detected: ${detected}/${gaveUpCases.length} (${((detected / gaveUpCases.length) * 100).toFixed(1)}%)`)
  }

  // ── Wrong claims detail ────────────────────────────────────────────
  const wrongItems = results.filter((r) => r.claimsCorrect < r.claimsTotal)
  if (wrongItems.length > 0) {
    console.log(`\n── Misgraded Claims (${wrongItems.length} items with errors) ──`)
    for (const r of wrongItems) {
      const wrongClaims = r.perClaim.filter((c) => !c.correct)
      for (const c of wrongClaims) {
        const type = c.actual && !c.expected ? "FP" : "FN"
        console.log(`  ${r.student.padEnd(20)} | ${r.concept.slice(0, 25).padEnd(25)} | ${type} | "${c.claim.slice(0, 55)}"`)
      }
    }
  }

  // ── Save ───────────────────────────────────────────────────────────
  saveResult(`grader_${promptVersion}`, {
    model: graderModel,
    promptVersion,
    mode: "subclaims",
    totalItems: results.length,
    totalClaims,
    claimAccuracy: correctClaims / totalClaims,
    perfectItemRate: perfectItems / results.length,
    falsePositives,
    falseNegatives,
    perStudent: SYNTHETIC_STUDENTS.map((s) => {
      const sr = results.filter((r) => r.student === s.id)
      const tc = sr.reduce((sum, r) => sum + r.claimsTotal, 0)
      const cc = sr.reduce((sum, r) => sum + r.claimsCorrect, 0)
      return {
        id: s.id,
        label: s.label,
        claimAccuracy: cc / tc,
        perfectItems: sr.filter((r) => r.claimsCorrect === r.claimsTotal).length,
        totalItems: sr.length,
      }
    }),
    details: results,
  })
}

main().catch(console.error)
