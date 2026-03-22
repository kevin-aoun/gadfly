import { NextResponse } from "next/server"
import { extractText } from "@/lib/ingest/extract"

export const runtime = "nodejs"

// Max 10MB per file
const MAX_FILE_SIZE = 10 * 1024 * 1024

export async function POST(req: Request) {
  try {
    const formData = await req.formData()
    const files = formData.getAll("files") as File[]

    if (!files.length) {
      return NextResponse.json(
        { error: "No files provided" },
        { status: 400 }
      )
    }

    const results: { name: string; text: string; error?: string }[] = []

    for (const file of files) {
      if (file.size > MAX_FILE_SIZE) {
        results.push({
          name: file.name,
          text: "",
          error: `File exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit`,
        })
        continue
      }

      const ext = file.name.split(".").pop()?.toLowerCase()
      if (!ext || !["docx", "pptx", "pdf"].includes(ext)) {
        results.push({
          name: file.name,
          text: "",
          error: `Unsupported file type: .${ext}`,
        })
        continue
      }

      try {
        const buffer = Buffer.from(await file.arrayBuffer())
        const text = await extractText(buffer)
        results.push({ name: file.name, text })
      } catch (err) {
        console.error(`Failed to parse ${file.name}:`, err)
        results.push({
          name: file.name,
          text: "",
          error: `Parse failed: ${err instanceof Error ? err.message : "unknown error"}`,
        })
      }
    }

    return NextResponse.json({ files: results })
  } catch (err) {
    console.error("Ingest error:", err)
    return NextResponse.json(
      { error: "Failed to process files" },
      { status: 500 }
    )
  }
}
