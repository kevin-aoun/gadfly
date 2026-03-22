import type { STTProvider, STTProviderConfig, STTEvent, STTEventHandler } from "./types"

/**
 * Deepgram STT provider using raw WebSocket (no SDK needed in browser).
 * Model: nova-2 — good accuracy, lowest cost current-gen model.
 */
export class DeepgramSTT implements STTProvider {
  private socket: WebSocket | null = null
  private handlers = new Set<STTEventHandler>()
  private config: Required<STTProviderConfig>

  constructor(config: STTProviderConfig) {
    this.config = {
      apiKey: config.apiKey,
      language: config.language ?? "en",
      interimResults: config.interimResults ?? true,
    }
  }

  async connect(): Promise<void> {
    const params = new URLSearchParams({
      model: "nova-2",
      language: this.config.language,
      punctuate: "true",
      smart_format: "true",
      interim_results: String(this.config.interimResults),
      utterance_end_ms: "2000",
      vad_events: "true",
    })

    this.socket = new WebSocket(
      `wss://api.deepgram.com/v1/listen?${params}`,
      ["token", this.config.apiKey]
    )

    return new Promise((resolve, reject) => {
      if (!this.socket) return reject(new Error("Socket not created"))

      this.socket.onopen = () => {
        this.emit({ type: "open" })
        resolve()
      }

      this.socket.onerror = () => {
        reject(new Error("Deepgram WebSocket connection failed"))
      }

      this.socket.onclose = () => {
        this.emit({ type: "close" })
      }

      this.socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)

          if (data.type === "Results") {
            const transcript = data.channel?.alternatives?.[0]?.transcript ?? ""
            if (transcript) {
              this.emit({
                type: "transcript",
                text: transcript,
                isFinal: data.is_final ?? false,
              })
            }
          } else if (data.type === "SpeechStarted") {
            this.emit({ type: "speech_started" })
          } else if (data.type === "UtteranceEnd") {
            this.emit({ type: "utterance_end" })
          }
        } catch {
          // ignore malformed messages
        }
      }
    })
  }

  sendAudio(data: Blob | ArrayBuffer): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(data)
    }
  }

  disconnect(): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type: "CloseStream" }))
      this.socket.close()
    }
    this.socket = null
  }

  on(handler: STTEventHandler): void {
    this.handlers.add(handler)
  }

  off(handler: STTEventHandler): void {
    this.handlers.delete(handler)
  }

  private emit(event: STTEvent): void {
    this.handlers.forEach((h) => h(event))
  }
}
