import { NextResponse } from "next/server"
import { extractText } from "@/lib/ingest/extract"
import { generateRubric, type SourceFile, type RubricHyperParams } from "@/lib/rubric/generate"
import { db } from "@/lib/db"
import { sessions, checklists } from "@/lib/db/schema"

export const runtime = "nodejs"

const MAX_FILE_SIZE = 10 * 1024 * 1024

async function parseFiles(files: File[]): Promise<SourceFile[]> {
  const results: SourceFile[] = []
  for (const file of files) {
    if (file.size > MAX_FILE_SIZE) continue
    try {
      const buffer = Buffer.from(await file.arrayBuffer())
      const text = await extractText(buffer)
      if (text) results.push({ name: file.name, text })
    } catch (err) {
      console.error(`Failed to parse ${file.name}:`, err)
    }
  }
  return results
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData()
    const topic = formData.get("topic") as string
    const sessionId = formData.get("sessionId") as string
    const soulPrompt = formData.get("soulPrompt") as string
    const hints = parseInt(formData.get("hints") as string) || 3
    const maxQuestions = parseInt(formData.get("maxQuestions") as string) || 20
    const bloomFocus = (formData.get("bloomFocus") as string) || "balanced"
    const fileWeightsRaw = formData.get("fileWeights") as string
    const fileWeights = fileWeightsRaw ? JSON.parse(fileWeightsRaw) : {}
    const materialFileList = formData.getAll("materials") as File[]
    const rubricFileList = formData.getAll("rubric") as File[]

    if (!topic?.trim() || !sessionId) {
      return NextResponse.json(
        { error: "Missing topic or sessionId" },
        { status: 400 }
      )
    }

    // Extract text from files, keeping filename association
    const materialFiles = await parseFiles(materialFileList)
    const rubricFiles = await parseFiles(rubricFileList)

    // Generate rubric checklist (3-tier resolution)
    console.log(`[SESSION START] maxQuestions=${maxQuestions}, bloomFocus=${bloomFocus}, files=${materialFiles.length}`)
    const rubricResult = await generateRubric({
      topic: topic.trim(),
      materialFiles,
      rubricFiles,
      hyperParams: {
        maxQuestions,
        bloomFocus: bloomFocus as RubricHyperParams["bloomFocus"],
        fileWeights,
      },
    })
    console.log(`[SESSION START] Generated ${rubricResult.items.length} checklist items (tier ${rubricResult.tier})`)

    // Persist session to DB
    await db.insert(sessions).values({
      id: sessionId,
      topic: topic.trim(),
      soulPrompt,
      hints,
      startedAt: new Date(),
    })

    // Persist checklist items
    if (rubricResult.items.length > 0) {
      await db.insert(checklists).values(
        rubricResult.items.map((item) => ({
          id: item.id,
          sessionId,
          concept: item.concept,
          claim: item.claim,
          claims: JSON.stringify(item.claims),
          bloomLevel: item.bloomLevel,
          source: item.source,
          status: item.status,
          hintsUsed: item.hintsUsed,
        }))
      )
    }

    return NextResponse.json({
      sessionId,
      tier: rubricResult.tier,
      checklistCount: rubricResult.items.length,
      checklist: rubricResult.items,
    })
  } catch (err) {
    console.error("Session start error:", err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to start session" },
      { status: 500 }
    )
  }
}
