/**
 * Provider-agnostic STT interface.
 * Swap Deepgram for Cartesia, Whisper, etc. by implementing this interface.
 */

export type STTEvent =
  | { type: "transcript"; text: string; isFinal: boolean }
  | { type: "speech_started" }
  | { type: "utterance_end" }
  | { type: "error"; error: Error }
  | { type: "open" }
  | { type: "close" }

export type STTEventHandler = (event: STTEvent) => void

export interface STTProvider {
  /** Connect to the STT service and begin listening. */
  connect(): Promise<void>

  /** Send raw audio data (e.g. from MediaRecorder). */
  sendAudio(data: Blob | ArrayBuffer): void

  /** Gracefully close the connection. */
  disconnect(): void

  /** Register an event handler. */
  on(handler: STTEventHandler): void

  /** Remove an event handler. */
  off(handler: STTEventHandler): void
}

export interface STTProviderConfig {
  /** API key or temporary token. */
  apiKey: string
  /** Language code (default: "en"). */
  language?: string
  /** Enable interim (partial) results. */
  interimResults?: boolean
}
