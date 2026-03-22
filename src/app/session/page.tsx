"use client"

import { Suspense, useCallback, useEffect, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Eye, EyeOff, Loader2, Palette } from "lucide-react"
import { MicSelector } from "@/components/ui/mic-selector"
import { Switch } from "@/components/ui/switch"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { VoiceOrb } from "@/components/session/voice-orb"
import { TranscriptPanel } from "@/components/session/transcript-panel"
import { SessionControls } from "@/components/session/session-controls"
import { useVoiceSession } from "@/lib/hooks/use-voice-session"
import { AccentColorPicker, DEFAULT_ACCENT } from "@/components/setup/color-picker"
import type { TranscriptMessage } from "@/lib/types"

export default function SessionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <Loader2 className="text-muted-foreground size-8 animate-spin" />
        </div>
      }
    >
      <SessionContent />
    </Suspense>
  )
}

function SessionContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const topic = searchParams.get("topic") || "General Knowledge"

  const [elapsed, setElapsed] = useState(0)
  const [showTranscript, setShowTranscript] = useState(false)
  const [accentColors, setAccentColors] = useState<[string, string]>(() => {
    if (typeof window === "undefined") return DEFAULT_ACCENT
    try {
      const saved = sessionStorage.getItem("gadfly-accent")
      return saved ? JSON.parse(saved) : DEFAULT_ACCENT
    } catch {
      return DEFAULT_ACCENT
    }
  })
  const [micDeviceId, setMicDeviceId] = useState("")
  const [isStarting, setIsStarting] = useState(true)
  const hasStartedRef = useRef(false)

  // Soul prompt from setup page (custom personality)
  const soulRef = useRef<string | null>(null)
  if (typeof window !== "undefined" && soulRef.current === null) {
    soulRef.current = sessionStorage.getItem("gadfly-soul") || ""
  }

  // Session ID from setup — matches the one used by /api/session/start
  const sessionIdRef = useRef<string>(
    (typeof window !== "undefined"
      ? sessionStorage.getItem("gadfly-session-id")
      : null) || crypto.randomUUID()
  )

  const handleUserUtterance = useCallback(
    async (text: string, speak: (text: string) => Promise<void>) => {
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            topic,
            soul: soulRef.current,
            sessionId: sessionIdRef.current,
          }),
        })

        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: "Chat request failed" }))
          console.error("Chat API error:", err.error)
          return
        }

        const { response } = await res.json()

        await speak(response)
      } catch (err) {
        console.error("Failed to get AI response:", err)
      }
    },
    [topic]
  )

  const {
    agentState,
    messages,
    interimText,
    isConnected,
    start,
    stop,
    speak,
    muted,
    toggleMute,
  } = useVoiceSession({
    onUserUtterance: (text) => handleUserUtterance(text, speak),
  })

  // Timer — only ticks while connected
  useEffect(() => {
    if (!isConnected) return
    const interval = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(interval)
  }, [isConnected])

  // Auto-start session: connect STT, then send opening message to LLM
  useEffect(() => {
    if (hasStartedRef.current) return
    hasStartedRef.current = true

    const init = async () => {
      try {
        await start()
        setIsStarting(false)

        // Get the AI's opening question (no message = opening)
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topic,
            soul: soulRef.current,
            sessionId: sessionIdRef.current,
          }),
        })

        if (res.ok) {
          const { response } = await res.json()
          await speak(response)
        }
      } catch (err) {
        console.error("Failed to start session:", err)
        setIsStarting(false)
      }
    }

    init()
  }, [start, speak, topic])

  const handleEndSession = useCallback(async () => {
    stop()
    try {
      await fetch("/api/session/end", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: sessionIdRef.current }),
      })
    } catch (err) {
      console.error("Failed to end session:", err)
    }
    router.push(`/results/${sessionIdRef.current}`)
  }, [router, stop])

  const currentQuestion =
    messages.filter((m) => m.role === "ai").slice(-1)[0]?.content ?? ""

  if (isStarting) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        <Loader2 className="text-muted-foreground size-8 animate-spin" />
        <p className="text-muted-foreground text-sm">
          Starting session — requesting microphone access...
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Top controls */}
      <div className="flex items-center justify-end gap-4 px-4 pt-3 sm:px-6">
        {/* Mic selector */}
        <MicSelector
          value={micDeviceId}
          onValueChange={setMicDeviceId}
          muted={muted}
          onMutedChange={() => toggleMute()}
        />

        {/* Color picker */}
        <Popover>
          <PopoverTrigger className="text-muted-foreground hover:text-foreground flex items-center gap-1.5 text-sm transition-colors">
            <Palette className="size-4" />
            <span
              className="size-4 rounded-full ring-1 ring-white/20"
              style={{
                background: `linear-gradient(135deg, ${accentColors[0]} 50%, ${accentColors[1]} 50%)`,
              }}
            />
          </PopoverTrigger>
          <PopoverContent align="end" className="w-64">
            <AccentColorPicker colors={accentColors} onChange={setAccentColors} />
          </PopoverContent>
        </Popover>

        {/* Transcript toggle */}
        <div className="flex items-center gap-2">
          <label
            htmlFor="transcript-toggle"
            className="text-muted-foreground flex items-center gap-1.5 text-sm"
          >
            {showTranscript ? (
              <Eye className="size-4" />
            ) : (
              <EyeOff className="size-4" />
            )}
            Transcript
          </label>
          <Switch
            id="transcript-toggle"
            checked={showTranscript}
            onCheckedChange={setShowTranscript}
          />
        </div>
      </div>

      {/* Main content */}
      <div className="flex min-h-0 flex-1 gap-4 px-4 pb-4 sm:px-6">
        {/* Orb + question + controls — stacked vertically */}
        <div className="flex flex-1 flex-col items-center gap-6 py-4">
          {/* Orb — fixed size, never shrinks */}
          <div className="shrink-0">
            <VoiceOrb agentState={agentState} colors={accentColors} />
          </div>

          {/* Current question */}
          {currentQuestion && (
            <div className="bg-muted/50 w-full max-w-lg rounded-xl px-6 py-4 text-center">
              <p className="text-muted-foreground mb-1 text-xs font-medium uppercase tracking-wider">
                Current Question
              </p>
              <p className="text-sm leading-relaxed">{currentQuestion}</p>
            </div>
          )}

          {/* Interim text (what user is currently saying) */}
          {interimText && (
            <p className="text-muted-foreground animate-pulse text-center text-sm italic">
              {interimText}...
            </p>
          )}

          {/* Controls pinned at bottom */}
          <div className="mt-auto">
            <SessionControls
              elapsed={elapsed}
              muted={muted}
              onToggleMute={toggleMute}
              onEndSession={handleEndSession}
            />
          </div>
        </div>

        {/* Transcript panel — desktop side panel, height locked to parent */}
        {showTranscript && (
          <TranscriptPanel
            messages={messages}
            visible={showTranscript}
            className="hidden h-full w-80 shrink-0 lg:flex xl:w-96"
          />
        )}
      </div>

      {/* Mobile transcript — bottom sheet */}
      {showTranscript && (
        <div className="border-border h-56 shrink-0 border-t lg:hidden">
          <TranscriptPanel
            messages={messages}
            visible={showTranscript}
            className="h-full rounded-none border-0"
          />
        </div>
      )}
    </div>
  )
}
