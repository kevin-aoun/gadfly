import { ChatOpenAI } from "@langchain/openai"
import { SystemMessage, HumanMessage } from "@langchain/core/messages"
import type { ChecklistItem, RubricResult, BloomLevel } from "./types"
import { loadSkill } from "@/lib/skills"

const model = new ChatOpenAI({
  modelName: process.env.LLM_MODEL ?? "anthropic/claude-sonnet-4",
  temperature: 0.3,
  maxTokens: 4000,
  configuration: {
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY,
  },
})

const BLOOM_LEVELS: BloomLevel[] = [
  "remember",
  "understand",
  "apply",
  "analyze",
  "evaluate",
  "create",
]

export type SourceFile = { name: string; text: string }

export interface RubricHyperParams {
  maxQuestions: number
  bloomFocus: "lower" | "balanced" | "higher"
  fileWeights: Record<string, number> // filename → weight percentage
}

const DEFAULT_HYPER: RubricHyperParams = {
  maxQuestions: 20,
  bloomFocus: "balanced",
  fileWeights: {},
}

function bloomInstruction(focus: RubricHyperParams["bloomFocus"]): string {
  switch (focus) {
    case "lower":
      return "Focus primarily on Remember and Understand levels. Include a few Apply items but avoid higher-order levels."
    case "higher":
      return "Focus primarily on Analyze, Evaluate, and Create levels. Include some Apply items but minimize Remember/Understand."
    default:
      return "Distribute items across all Bloom's taxonomy levels."
  }
}

const ITEM_SCHEMA = `Respond with ONLY valid JSON — an array of objects with these fields:
- concept: the topic/concept name (short)
- claim: a specific testable claim or question the student should be able to answer
- claims: an array of 3-5 boolean sub-claims. Each sub-claim is a single factual assertion the student must demonstrate. Written as "Student identified/mentioned/explained [specific fact]". These will be checked individually as true/false.
- bloomLevel: one of ${BLOOM_LEVELS.join(", ")}

No markdown, no commentary. Just the JSON array.`

// ── Tier 1: Instructor rubric uploaded ──────────────────────────────
async function generateFromRubric(
  rubricFiles: SourceFile[],
  materialFiles: SourceFile[],
  topic: string,
  hyper: RubricHyperParams
): Promise<RubricResult> {
  const allItems: ChecklistItem[] = []

  for (const rubricFile of rubricFiles) {
    const materialContext = materialFiles.length
      ? `\n\nCOURSE MATERIAL (for context):\n${materialFiles.map((f) => f.text.slice(0, 4000)).join("\n\n---\n\n")}`
      : ""

    const response = await model.invoke([
      new SystemMessage(`${loadSkill("rubric/rubric-tier1")}

Generate up to ${hyper.maxQuestions} items total.
${bloomInstruction(hyper.bloomFocus)}

${ITEM_SCHEMA}`),
      new HumanMessage(`TOPIC: ${topic}\n\nINSTRUCTOR RUBRIC:\n${rubricFile.text.slice(0, 6000)}${materialContext}`),
    ])

    allItems.push(...parseChecklistResponse(response.content, rubricFile.name))
  }

  return { tier: 1, items: allItems.slice(0, hyper.maxQuestions) }
}

// ── Tier 2: Material uploaded, no rubric ────────────────────────────
async function generateFromMaterial(
  materialFiles: SourceFile[],
  topic: string,
  hyper: RubricHyperParams
): Promise<RubricResult> {
  const allItems: ChecklistItem[] = []

  // Calculate per-file question counts based on pip weights (1-5)
  const totalWeight = materialFiles.reduce((s, f) => s + (hyper.fileWeights[f.name] ?? 3), 0)
  const perFileCounts = materialFiles.map((f) => {
    const weight = hyper.fileWeights[f.name] ?? 3
    return Math.max(2, Math.round((weight / totalWeight) * hyper.maxQuestions))
  })

  for (let i = 0; i < materialFiles.length; i++) {
    const file = materialFiles[i]
    const targetCount = perFileCounts[i]

    const response = await model.invoke([
      new SystemMessage(`${loadSkill("rubric/rubric-tier2")}

Generate exactly ${targetCount} items for this file.
${bloomInstruction(hyper.bloomFocus)}

${ITEM_SCHEMA}`),
      new HumanMessage(`TOPIC: ${topic}\n\nCOURSE MATERIAL (from "${file.name}"):\n${file.text.slice(0, 12000)}`),
    ])

    allItems.push(...parseChecklistResponse(response.content, file.name))
  }

  return { tier: 2, items: allItems.slice(0, hyper.maxQuestions) }
}

// ── Tier 3: No material — Bloom's scaffold only ────────────────────
async function generateFromTopic(topic: string, hyper: RubricHyperParams): Promise<RubricResult> {
  const response = await model.invoke([
    new SystemMessage(`${loadSkill("rubric/rubric-tier3")}

Generate exactly ${hyper.maxQuestions} items that probe understanding at different depths.
${bloomInstruction(hyper.bloomFocus)}

${ITEM_SCHEMA}`),
    new HumanMessage(`TOPIC: ${topic}`),
  ])

  return { tier: 3, items: parseChecklistResponse(response.content, null).slice(0, hyper.maxQuestions) }
}

// ── Parser ──────────────────────────────────────────────────────────
function parseChecklistResponse(
  content: string | { type?: string; text?: string }[],
  source: string | null
): ChecklistItem[] {
  let text = ""
  if (typeof content === "string") {
    text = content
  } else if (Array.isArray(content)) {
    text = content
      .map((block) => (block.type === "text" ? block.text : ""))
      .join("")
  }

  text = text.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim()

  const parsed = JSON.parse(text) as {
    concept: string
    claim: string
    claims: string[]
    bloomLevel: string
  }[]

  return parsed.map((item, i) => ({
    id: `chk-${Date.now()}-${i}`,
    concept: item.concept,
    claim: item.claim,
    claims: Array.isArray(item.claims) ? item.claims : [],
    bloomLevel: BLOOM_LEVELS.includes(item.bloomLevel as BloomLevel)
      ? (item.bloomLevel as BloomLevel)
      : "understand",
    source,
    status: -1 as const,
    needsReview: false,
    hintsUsed: 0,
  }))
}

// ── Main entry point ────────────────────────────────────────────────
export async function generateRubric(opts: {
  topic: string
  materialFiles: SourceFile[]
  rubricFiles: SourceFile[]
  hyperParams?: Partial<RubricHyperParams>
}): Promise<RubricResult> {
  const { topic, materialFiles, rubricFiles } = opts
  const hyper: RubricHyperParams = { ...DEFAULT_HYPER, ...opts.hyperParams }

  if (rubricFiles.length > 0) {
    return generateFromRubric(rubricFiles, materialFiles, topic, hyper)
  }

  if (materialFiles.length > 0) {
    return generateFromMaterial(materialFiles, topic, hyper)
  }

  return generateFromTopic(topic, hyper)
}
