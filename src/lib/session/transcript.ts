/**
 * System event persistence for the transcript.
 * Events like hints, grading, and topic transitions are saved alongside
 * student/AI messages so the transcript view can show the full picture.
 */

import { db } from "@/lib/db"
import { transcripts } from "@/lib/db/schema"

export type SystemEventType = "hint" | "grade" | "topic_change" | "session_complete"

/**
 * Save a system event to the transcript table.
 * Stored as role="system" with JSON content.
 */
export async function saveSystemEvent(
  sessionId: string,
  event: SystemEventType,
  data: Record<string, unknown>
) {
  try {
    await db.insert(transcripts).values({
      sessionId,
      role: "system",
      content: JSON.stringify({ event, ...data }),
      timestamp: new Date(),
    })
  } catch {
    // Session may not exist in DB yet
  }
}
