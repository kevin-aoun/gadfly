import type { TTSProvider, TTSProviderConfig, TTSEvent, TTSEventHandler } from "./types"

/**
 * ElevenLabs TTS provider.
 * Uses the /api/tts proxy route to keep the API key server-side.
 * Model: eleven_flash_v2_5 — low latency, low cost workhorse.
 */
export class ElevenLabsTTS implements TTSProvider {
  private audio: HTMLAudioElement | null = null
  private speaking = false
  private handlers = new Set<TTSEventHandler>()
  private voiceId: string

  constructor(config?: TTSProviderConfig) {
    // Rachel is a good default voice
    this.voiceId = config?.voiceId ?? "hA4zGnmTwX2NQiTRMt7o"
  }

  async speak(text: string): Promise<void> {
    this.stop()

    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voiceId: this.voiceId }),
    })

    if (!res.ok) {
      const msg = await res.text().catch(() => "TTS request failed")
      this.emit({ type: "error", error: new Error(msg) })
      return
    }

    const blob = await res.blob()
    const url = URL.createObjectURL(blob)

    this.audio = new Audio(url)
    this.speaking = true
    this.emit({ type: "start" })

    this.audio.onended = () => {
      this.speaking = false
      URL.revokeObjectURL(url)
      this.emit({ type: "end" })
    }

    this.audio.onerror = () => {
      this.speaking = false
      URL.revokeObjectURL(url)
      this.emit({ type: "error", error: new Error("Audio playback failed") })
    }

    await this.audio.play()
  }

  stop(): void {
    if (this.audio) {
      this.audio.pause()
      this.audio.src = ""
      this.audio = null
    }
    if (this.speaking) {
      this.speaking = false
      this.emit({ type: "end" })
    }
  }

  isSpeaking(): boolean {
    return this.speaking
  }

  on(handler: TTSEventHandler): void {
    this.handlers.add(handler)
  }

  off(handler: TTSEventHandler): void {
    this.handlers.delete(handler)
  }

  private emit(event: TTSEvent): void {
    this.handlers.forEach((h) => h(event))
  }
}
