import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { sessions } from "@/lib/db/schema"
import { eq } from "drizzle-orm"

export async function POST(req: Request) {
  const { sessionId, topic } = await req.json()

  if (!sessionId || !topic?.trim()) {
    return NextResponse.json(
      { error: "Missing sessionId or topic" },
      { status: 400 }
    )
  }

  await db
    .update(sessions)
    .set({ topic: topic.trim() })
    .where(eq(sessions.id, sessionId))

  return NextResponse.json({ ok: true })
}
