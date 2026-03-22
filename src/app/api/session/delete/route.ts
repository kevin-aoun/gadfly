import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { sessions, checklists, transcripts } from "@/lib/db/schema"
import { eq } from "drizzle-orm"

export async function POST(req: Request) {
  const { sessionId } = await req.json()

  if (!sessionId) {
    return NextResponse.json(
      { error: "Missing sessionId" },
      { status: 400 }
    )
  }

  // Delete in order: transcripts → checklists → session (foreign key deps)
  await db.delete(transcripts).where(eq(transcripts.sessionId, sessionId))
  await db.delete(checklists).where(eq(checklists.sessionId, sessionId))
  await db.delete(sessions).where(eq(sessions.id, sessionId))

  return NextResponse.json({ ok: true })
}
