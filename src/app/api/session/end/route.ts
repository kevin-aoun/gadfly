import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { sessions, checklists } from "@/lib/db/schema"
import { eq, and, gt } from "drizzle-orm"

export async function POST(req: Request) {
  try {
    const { sessionId } = await req.json()

    if (!sessionId) {
      return NextResponse.json(
        { error: "Missing sessionId" },
        { status: 400 }
      )
    }

    // Mark session as ended
    await db
      .update(sessions)
      .set({ endedAt: new Date() })
      .where(eq(sessions.id, sessionId))

    // Items that were discussed (hintsUsed > 0) but never graded → mark as weak
    // Truly untouched items (hintsUsed = 0, status = -1) stay as ungraded
    await db
      .update(checklists)
      .set({ status: 0 })
      .where(
        and(
          eq(checklists.sessionId, sessionId),
          eq(checklists.status, -1),
          gt(checklists.hintsUsed, 0)
        )
      )
    console.log(`[SESSION END] Marked in-progress items as weak for ${sessionId}`)

    // Load final results
    const items = await db.query.checklists.findMany({
      where: eq(checklists.sessionId, sessionId),
    })

    const session = await db.query.sessions.findFirst({
      where: eq(sessions.id, sessionId),
    })

    const counts = {
      strong: items.filter((i) => i.status === 1 && !i.needsReview).length,
      inProgress: items.filter((i) => i.status === 0.5 && !i.needsReview).length,
      weak: items.filter((i) => i.status === 0 && !i.needsReview).length,
      needsReview: items.filter((i) => i.needsReview).length,
      ungraded: items.filter((i) => i.status === -1).length,
      total: items.length,
    }

    console.log(`[SESSION END] ${sessionId}:`, counts)

    return NextResponse.json({
      sessionId,
      topic: session?.topic,
      counts,
      items,
    })
  } catch (err) {
    console.error("[SESSION END] Error:", err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to end session" },
      { status: 500 }
    )
  }
}
