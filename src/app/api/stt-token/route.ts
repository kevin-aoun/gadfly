import { NextResponse } from "next/server"

/**
 * Returns the Deepgram API key for the client to open a WebSocket.
 *
 * In production you'd mint a short-lived scoped key via the Deepgram API.
 * For now we just pass through the key — the session is ephemeral.
 */
export async function GET() {
  const key = process.env.DEEPGRAM_API_KEY
  if (!key) {
    return NextResponse.json(
      { error: "DEEPGRAM_API_KEY not configured" },
      { status: 500 }
    )
  }

  return NextResponse.json({ key })
}
