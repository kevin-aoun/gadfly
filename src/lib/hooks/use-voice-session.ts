"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { STTProvider } from "@/lib/stt"
import type { TTSProvider } from "@/lib/tts"
import { DeepgramSTT } from "@/lib/stt"
import { ElevenLabsTTS } from "@/lib/tts"
import type { TranscriptMessage } from "@/lib/types"

export type AgentState = "listening" | "thinking" | "talking" | null

interface UseVoiceSessionOptions {
  /** Called when the user finishes speaking (final transcript). */
  onUserUtterance?: (text: string) => void
}

interface UseVoiceSessionReturn {
  /** Current agent state for orb animation. */
  agentState: AgentState
  /** All transcript messages so far. */
  messages: TranscriptMessage[]
  /** Current interim (partial) transcript while user is speaking. */
  interimText: string
  /** Whether the session is actively connected. */
  isConnected: boolean
  /** Start listening — requests mic permission and connects STT. */
  start: () => Promise<void>
  /** Stop the session. */
  stop: () => void
  /** Have the AI speak text (uses TTS). */
  speak: (text: string) => Promise<void>
  /** Whether mic is muted. */
  muted: boolean
  /** Toggle mic mute. */
  toggleMute: () => void
}

/**
 * Hook that manages the full voice session lifecycle:
 * - Microphone capture → STT (Deepgram)
 * - TTS playback (ElevenLabs)
 * - Agent state for orb animation
 * - Transcript accumulation
 *
 * Providers are swappable — just change the constructors below.
 */
export function useVoiceSession(
  options?: UseVoiceSessionOptions
): UseVoiceSessionReturn {
  const [agentState, setAgentState] = useState<AgentState>(null)
  const [messages, setMessages] = useState<TranscriptMessage[]>([])
  const [interimText, setInterimText] = useState("")
  const [isConnected, setIsConnected] = useState(false)
  const [muted, setMuted] = useState(false)

  const sttRef = useRef<STTProvider | null>(null)
  const ttsRef = useRef<TTSProvider | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const elapsedRef = useRef(0)
  const onUserUtteranceRef = useRef(options?.onUserUtterance)

  useEffect(() => {
    onUserUtteranceRef.current = options?.onUserUtterance
  }, [options?.onUserUtterance])

  // Accumulate final transcript segments into a full utterance
  const pendingUtterance = useRef("")

  const addMessage = useCallback(
    (role: "ai" | "student", content: string) => {
      setMessages((prev) => [
        ...prev,
        { role, content, timestamp: elapsedRef.current },
      ])
    },
    []
  )

  const start = useCallback(async () => {
    // 1. Get Deepgram token from our API route
    const tokenRes = await fetch("/api/stt-token")
    if (!tokenRes.ok) throw new Error("Failed to get STT token")
    const { key } = await tokenRes.json()

    // 2. Create providers
    // --- SWAP THESE TO CHANGE PROVIDERS ---
    const stt = new DeepgramSTT({ apiKey: key })
    const tts = new ElevenLabsTTS()
    // --------------------------------------

    sttRef.current = stt
    ttsRef.current = tts

    // 3. Wire up STT events
    stt.on((event) => {
      switch (event.type) {
        case "open":
          setIsConnected(true)
          setAgentState("listening")
          break
        case "transcript":
          // Interrupt: if AI is talking and real words are detected, stop TTS
          if (ttsRef.current?.isSpeaking()) {
            ttsRef.current.stop()
            setAgentState("listening")
          }
          if (event.isFinal) {
            pendingUtterance.current += (pendingUtterance.current ? " " : "") + event.text
            setInterimText("")
          } else {
            setInterimText(event.text)
          }
          break
        case "utterance_end":
          if (pendingUtterance.current.trim()) {
            const text = pendingUtterance.current.trim()
            pendingUtterance.current = ""
            addMessage("student", text)
            onUserUtteranceRef.current?.(text)
          }
          break
        case "close":
          setIsConnected(false)
          setAgentState(null)
          break
      }
    })

    // 4. Wire up TTS events
    tts.on((event) => {
      switch (event.type) {
        case "start":
          setAgentState("talking")
          break
        case "end":
          setAgentState("listening")
          break
      }
    })

    // 5. Connect STT
    await stt.connect()

    // 6. Start microphone capture
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    streamRef.current = stream

    const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" })
    recorderRef.current = recorder

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        stt.sendAudio(e.data)
      }
    }

    recorder.start(250) // send audio chunks every 250ms

    // 7. Start elapsed timer
    const interval = setInterval(() => {
      elapsedRef.current += 1
    }, 1000)

    // Store interval for cleanup
    ;(recorder as unknown as Record<string, unknown>).__interval = interval
  }, [addMessage])

  const stop = useCallback(() => {
    // Stop recorder
    if (recorderRef.current) {
      const interval = (recorderRef.current as unknown as Record<string, unknown>).__interval as ReturnType<typeof setInterval>
      if (interval) clearInterval(interval)
      recorderRef.current.stop()
      recorderRef.current = null
    }

    // Stop mic
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null

    // Disconnect providers
    sttRef.current?.disconnect()
    ttsRef.current?.stop()
    sttRef.current = null
    ttsRef.current = null

    setIsConnected(false)
    setAgentState(null)
  }, [])

  const speak = useCallback(
    async (text: string) => {
      if (!ttsRef.current) return
      setAgentState("thinking")
      addMessage("ai", text)
      await ttsRef.current.speak(text)
    },
    [addMessage]
  )

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev
      // Mute/unmute the actual audio tracks
      streamRef.current?.getAudioTracks().forEach((t) => {
        t.enabled = !next
      })
      return next
    })
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      sttRef.current?.disconnect()
      ttsRef.current?.stop()
      recorderRef.current?.stop()
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  return {
    agentState,
    messages,
    interimText,
    isConnected,
    start,
    stop,
    speak,
    muted,
    toggleMute,
  }
}
