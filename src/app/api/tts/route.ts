import { NextResponse } from "next/server"

/**
 * Proxies TTS requests to ElevenLabs, keeping the API key server-side.
 * Model: eleven_flash_v2_5 — fast, cheap, good quality.
 */
export async function POST(req: Request) {
  const apiKey = process.env.ELEVENLABS_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: "ELEVENLABS_API_KEY not configured" },
      { status: 500 }
    )
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    )
  }

  const { text, voiceId = "hA4zGnmTwX2NQiTRMt7o" } = body as {
    text?: string
    voiceId?: string
  }

  if (!text || typeof text !== "string") {
    console.error("TTS: missing text. Body received:", JSON.stringify(body))
    return NextResponse.json(
      { error: "Missing or invalid 'text' field" },
      { status: 400 }
    )
  }

  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "xi-api-key": apiKey,
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_flash_v2_5",
        voice_settings: {
          stability: 0.4,
          similarity_boost: 0.75,
          speed: 1.12,
        },
      }),
    }
  )

  if (!res.ok) {
    const errText = await res.text().catch(() => "ElevenLabs API error")
    return NextResponse.json(
      { error: errText },
      { status: res.status }
    )
  }

  return new Response(res.body, {
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "no-store",
    },
  })
}
