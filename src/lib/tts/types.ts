/**
 * Provider-agnostic TTS interface.
 * Swap ElevenLabs for Cartesia, XTTS, etc. by implementing this interface.
 */

export type TTSEvent =
  | { type: "start" }
  | { type: "end" }
  | { type: "error"; error: Error }

export type TTSEventHandler = (event: TTSEvent) => void

export interface TTSProvider {
  /** Speak the given text. Returns when audio starts playing. */
  speak(text: string): Promise<void>

  /** Stop any currently playing audio. */
  stop(): void

  /** Whether audio is currently playing. */
  isSpeaking(): boolean

  /** Register an event handler. */
  on(handler: TTSEventHandler): void

  /** Remove an event handler. */
  off(handler: TTSEventHandler): void
}

export interface TTSProviderConfig {
  /** Voice ID to use. */
  voiceId?: string
}
