/**
 * Eval: Rubric Generator
 *
 * Tests whether the rubric generator correctly extracts concepts from
 * benchmark material. Compares generated checklist against ground truth.
 *
 * Metrics: precision, recall, F1 per file and overall.
 *
 * Usage: npx tsx evals/eval-rubric.ts [--model <model>] [--bloom <lower|balanced|higher>]
 */

import fs from "fs"
import path from "path"
import { generateRubric, type SourceFile } from "../src/lib/rubric/generate"
import {
  PROMPT_ENGINEERING_ITEMS,
  AI_ETHICS_ITEMS,
  type GroundTruthItem,
} from "./fixtures/ground-truth"
import { precisionRecall, printTable, saveResult } from "./utils"

const args = process.argv.slice(2)
const modelFlag = args.indexOf("--model")
const bloomFlag = args.indexOf("--bloom")

if (modelFlag !== -1 && args[modelFlag + 1]) {
  process.env.LLM_MODEL = args[modelFlag + 1]
}
const bloomFocus = (bloomFlag !== -1 && args[bloomFlag + 1]) || "balanced"

interface FileFixture {
  name: string
  mdPath: string
  groundTruth: GroundTruthItem[]
}

const FILES: FileFixture[] = [
  {
    name: "03- Prompt Engineering.pptx",
    mdPath: path.join(__dirname, "../docs/prompt-engineering.md"),
    groundTruth: PROMPT_ENGINEERING_ITEMS,
  },
  {
    name: "04- AI Ethics.pptx",
    mdPath: path.join(__dirname, "../docs/ai-ethics.md"),
    groundTruth: AI_ETHICS_ITEMS,
  },
]

async function main() {
  console.log("╔══════════════════════════════════════════╗")
  console.log("║       EVAL: Rubric Generator             ║")
  console.log("╚══════════════════════════════════════════╝")
  console.log(`Model: ${process.env.LLM_MODEL ?? "anthropic/claude-sonnet-4"}`)
  console.log(`Bloom focus: ${bloomFocus}`)
  console.log()

  const materialFiles: SourceFile[] = FILES.map((f) => ({
    name: f.name,
    text: fs.readFileSync(f.mdPath, "utf-8"),
  }))

  const startTime = Date.now()
  const result = await generateRubric({
    topic: "Prompt Engineering and AI Ethics",
    materialFiles,
    rubricFiles: [],
    hyperParams: {
      maxQuestions: 30,
      bloomFocus: bloomFocus as "lower" | "balanced" | "higher",
      fileWeights: {},
    },
  })
  const elapsed = Date.now() - startTime

  console.log(`Generated ${result.items.length} items (tier ${result.tier}) in ${(elapsed / 1000).toFixed(1)}s\n`)

  // ── Per-file evaluation ──────────────────────────────────────────
  const perFile: Record<string, { precision: number; recall: number; f1: number; generated: number; expected: number; matched: string[]; missed: string[]; spurious: string[] }> = {}

  for (const fixture of FILES) {
    const generated = result.items
      .filter((item) => item.source === fixture.name)
      .map((item) => item.concept)

    const expected = fixture.groundTruth.map((item) => item.concept)

    const metrics = precisionRecall(generated, expected)
    perFile[fixture.name] = {
      ...metrics,
      generated: generated.length,
      expected: expected.length,
    }
  }

  // ── Overall evaluation ───────────────────────────────────────────
  const allGenerated = result.items.map((item) => item.concept)
  const allExpected = [...PROMPT_ENGINEERING_ITEMS, ...AI_ETHICS_ITEMS].map((item) => item.concept)
  const overall = precisionRecall(allGenerated, allExpected)

  // ── Print results ────────────────────────────────────────────────
  console.log("── Per-file Results ──")
  printTable(
    ["File", "Generated", "Expected", "Precision", "Recall", "F1"],
    Object.entries(perFile).map(([file, m]) => [
      file.slice(0, 30),
      m.generated,
      m.expected,
      (m.precision * 100).toFixed(1) + "%",
      (m.recall * 100).toFixed(1) + "%",
      (m.f1 * 100).toFixed(1) + "%",
    ])
  )

  console.log("\n── Overall ──")
  printTable(
    ["Metric", "Value"],
    [
      ["Generated items", allGenerated.length],
      ["Ground truth items", allExpected.length],
      ["Matched", overall.matched.length],
      ["Precision", (overall.precision * 100).toFixed(1) + "%"],
      ["Recall", (overall.recall * 100).toFixed(1) + "%"],
      ["F1", (overall.f1 * 100).toFixed(1) + "%"],
    ]
  )

  if (overall.missed.length > 0) {
    console.log("\n── Missed concepts (in ground truth, not generated) ──")
    overall.missed.forEach((c) => console.log(`  ✗ ${c}`))
  }

  if (overall.spurious.length > 0) {
    console.log("\n── Extra concepts (generated, not in ground truth) ──")
    overall.spurious.forEach((c) => console.log(`  + ${c}`))
  }

  // ── Bloom distribution ───────────────────────────────────────────
  const bloomDist: Record<string, number> = {}
  for (const item of result.items) {
    bloomDist[item.bloomLevel] = (bloomDist[item.bloomLevel] ?? 0) + 1
  }
  console.log("\n── Bloom's Distribution ──")
  printTable(
    ["Level", "Count", "%"],
    Object.entries(bloomDist)
      .sort((a, b) => b[1] - a[1])
      .map(([level, count]) => [
        level,
        count,
        ((count / result.items.length) * 100).toFixed(1) + "%",
      ])
  )

  // ── Save ─────────────────────────────────────────────────────────
  saveResult("rubric", {
    model: process.env.LLM_MODEL ?? "anthropic/claude-sonnet-4",
    bloomFocus,
    elapsed,
    tier: result.tier,
    itemCount: result.items.length,
    overall: {
      precision: overall.precision,
      recall: overall.recall,
      f1: overall.f1,
      matched: overall.matched.length,
      missed: overall.missed,
      spurious: overall.spurious,
    },
    perFile,
    bloomDistribution: bloomDist,
    generatedItems: result.items.map((i) => ({
      concept: i.concept,
      claim: i.claim,
      bloomLevel: i.bloomLevel,
      source: i.source,
    })),
  })
}

main().catch(console.error)
