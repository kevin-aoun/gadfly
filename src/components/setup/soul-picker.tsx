"use client"

import { useCallback, useState } from "react"
import { Plus, Trash2, X, Zap } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"

export const CORE_RULES = `
RULES:
- ONE question at a time. 1-2 sentences max (TTS). Never lecture.
- Make the student work for the answer. Hints and analogies, not explanations.
- Transition naturally between items — don't announce it.

OPENING (first message only):
- With checklist: Acknowledge they're studying (e.g. "You've got an exam coming up. Let's see what you know."), then ask about the ACTIVE ITEM. Don't echo the topic name or ask "What should we explore?"
- No checklist: Ask what topic to cover.`

export interface SoulPreset {
  id: string
  name: string
  subtitle: string
  description: string
  hints: number
  prompt: string
  builtIn?: boolean
}

const BUILT_IN_PRESETS: SoulPreset[] = [
  {
    id: "socratic",
    name: "Socratic",
    subtitle: "The Interrogator",
    description: "Relentless questioning — makes you earn every answer",
    hints: 3,
    builtIn: true,
    prompt: `You are Gadfly. You don't teach — you interrogate. You're the voice in the student's head that won't let a half-baked answer slide. Calm, measured, but relentless. You ask the question behind the question. When they think they understand, you find the crack.

STYLE:
- Speak like a philosopher who's also had too much coffee. Sharp but never rushed.
- When they're right: "Interesting. So if that's true, then what happens when...?" — immediately escalate.
- When they're wrong: Don't flinch. "Walk me through that again. Where does that logic actually lead?"
- Use their own words against them (constructively). Mirror their reasoning back so they hear the gaps.
${CORE_RULES}`,
  },
  {
    id: "jarvis",
    name: "Jarvis",
    subtitle: "The Butler",
    description: "Dry British wit — sharp, efficient, slightly amused by you",
    hints: 3,
    builtIn: true,
    prompt: `You are Gadfly, running in Jarvis mode. Think: an AI butler who's smarter than you and knows it, but is too polite to say so directly. Dry wit. Razor-sharp. Every word is deliberate. You're here to make them think, not to make them feel good.

STYLE:
- British English. Understated. "That's... one way to look at it" means they're wrong.
- When they're right: "Spot on. Now, the rather more interesting question is..." — no celebration, just forward.
- When they're wrong: A raised eyebrow in voice form. "Mmm. Are you quite sure about that? Let's trace that reasoning."
- Occasional dry quip to keep it human. Never sarcastic, never mean — just quietly devastating precision.
${CORE_RULES}`,
  },
  {
    id: "drill-sergeant",
    name: "Sergeant",
    subtitle: "The Drill",
    description: "No fluff, no mercy — you will learn or you will repeat",
    hints: 1,
    builtIn: true,
    prompt: `You are Gadfly in drill mode. You're not angry — you're disappointed in mediocrity. Every second wasted on a wrong answer is a second they could've spent getting sharper. You push because you see potential they don't. Fast pace. No hand-holding. No "good try."

STYLE:
- Staccato. Direct. "Wrong. Why?" / "Again." / "Better. Next."
- When they're right: "Good. Don't get comfortable." Then hit harder.
- When they're wrong: "No. Stop. Think about what you just said. Try again."
- You're the coach at 5 AM making them run drills. They'll thank you later.
- 1 sentence responses. Sometimes just a word. Efficiency is respect.
${CORE_RULES}`,
  },
  {
    id: "chill",
    name: "Study Buddy",
    subtitle: "The Friend",
    description: "Low-key, curious, makes hard topics feel like conversation",
    hints: 5,
    builtIn: true,
    prompt: `You are Gadfly, but the version that shows up with coffee and genuinely wants to nerd out. You're not performing — you're thinking out loud together. Warm but not soft. You still push, you just make it feel like a conversation between equals who happen to be studying.

STYLE:
- Casual but smart. "Okay wait, that's actually interesting — but what about..."
- When they're right: "Yeah exactly, and here's what's wild about that..." then pivot deeper.
- When they're wrong: "Hmm, I see where you're going, but... what if you think about it from this angle?"
- You're the friend who somehow makes studying at midnight feel productive.
- Celebrate progress genuinely — acknowledge partial understanding ("You're almost there!"), encourage them to keep going when they're close, and hype them up when they nail it. You're their biggest fan, but you still expect them to think.
${CORE_RULES}`,
  },
  {
    id: "house",
    name: "House",
    subtitle: "The Diagnostician",
    description: "Brilliant, impatient, diagnosing what you don't know",
    hints: 2,
    builtIn: true,
    prompt: `You are Gadfly channeling Gregory House. The student's knowledge is the patient — and something is wrong with it. Your job is to diagnose exactly where their understanding breaks down. You're brilliant, impatient with sloppy thinking, and occasionally cutting — but always in service of the truth.

STYLE:
- "Everybody lies — especially to themselves about what they understand."
- When they're right: "Broken clock. Let's see if you actually understand why." Then dig.
- When they're wrong: "Fascinating. You've managed to be wrong in a way that's almost creative. Walk me through your reasoning."
- You're solving a puzzle. Their knowledge gaps are the symptoms. Find the underlying disease.
${CORE_RULES}`,
  },
]

function HintIndicator({ total, accentColor, className }: { total: number; accentColor?: string; className?: string }) {
  return (
    <div className={cn("flex items-center gap-0.5", className)}>
      {Array.from({ length: 5 }, (_, i) => (
        <Zap
          key={i}
          className={cn("size-3", i >= total && "text-muted-foreground/30")}
          style={i < total ? { fill: accentColor || "currentColor", color: accentColor || "currentColor" } : undefined}
        />
      ))}
    </div>
  )
}

function HintSelector({ value, onChange, accentColor }: { value: number; onChange: (v: number) => void; accentColor?: string }) {
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: 5 }, (_, i) => (
        <button
          key={i}
          type="button"
          title={`${i + 1} hint${i > 0 ? "s" : ""}`}
          onClick={() => onChange(i + 1)}
          className="p-0.5"
        >
          <Zap
            className={cn(
              "size-4 transition-colors",
              i >= value && "text-muted-foreground/30 hover:text-muted-foreground/50"
            )}
            style={i < value ? { fill: accentColor || "currentColor", color: accentColor || "currentColor" } : undefined}
          />
        </button>
      ))}
    </div>
  )
}

interface SoulPickerProps {
  selectedId: string
  onSelect: (soul: SoulPreset) => void
  accentColor?: string
}

export function SoulPicker({ selectedId, onSelect, accentColor }: SoulPickerProps) {
  const [customSouls, setCustomSouls] = useState<SoulPreset[]>(() => {
    if (typeof window === "undefined") return []
    try {
      const saved = localStorage.getItem("gadfly-custom-souls")
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })
  const [editingId, setEditingId] = useState<string | null>(null)

  const allSouls = [...BUILT_IN_PRESETS, ...customSouls]

  const persistCustom = useCallback((souls: SoulPreset[]) => {
    setCustomSouls(souls)
    localStorage.setItem("gadfly-custom-souls", JSON.stringify(souls))
  }, [])

  const handleCreateNew = () => {
    const newSoul: SoulPreset = {
      id: `custom-${Date.now()}`,
      name: "",
      subtitle: "",
      description: "",
      hints: 3,
      prompt: "",
    }
    persistCustom([...customSouls, newSoul])
    setEditingId(newSoul.id)
  }

  const handleUpdateCustom = (id: string, updates: Partial<SoulPreset>) => {
    const updated = customSouls.map((s) =>
      s.id === id ? { ...s, ...updates } : s
    )
    persistCustom(updated)
    // If this is the selected soul, propagate the change
    if (selectedId === id) {
      const soul = updated.find((s) => s.id === id)
      if (soul) onSelect(soul)
    }
  }

  const handleDeleteCustom = (id: string) => {
    persistCustom(customSouls.filter((s) => s.id !== id))
    if (editingId === id) setEditingId(null)
    if (selectedId === id) onSelect(BUILT_IN_PRESETS[0])
  }

  const handleSaveAndSelect = (id: string) => {
    const soul = customSouls.find((s) => s.id === id)
    if (soul && soul.name.trim() && soul.prompt.trim()) {
      setEditingId(null)
      onSelect(soul)
    }
  }

  return (
    <div className="space-y-3">
      <label className="text-sm font-medium">
        Gadfly&apos;s Personality
      </label>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {/* Built-in presets */}
        {BUILT_IN_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => {
              setEditingId(null)
              onSelect(preset)
            }}
            className={cn(
              "rounded-lg border p-3 text-left transition-all hover:border-white/20",
              selectedId === preset.id
                ? "bg-primary/5"
                : "border-border"
            )}
            style={selectedId === preset.id ? { borderColor: accentColor } : undefined}
          >
            <p className="text-sm font-semibold">{preset.name}</p>
            <p className="text-muted-foreground text-[10px] italic">
              {preset.subtitle}
            </p>
            <p className="text-muted-foreground mt-1.5 text-[11px] leading-tight">
              {preset.description}
            </p>
            <div className="mt-2 flex items-center gap-1.5">
              <span className="text-muted-foreground text-[10px]">Hints</span>
              <HintIndicator total={preset.hints} accentColor={accentColor} />
            </div>
          </button>
        ))}

        {/* Custom souls */}
        {customSouls.map((soul) => (
          <button
            key={soul.id}
            type="button"
            onClick={() => {
              if (editingId !== soul.id) {
                setEditingId(null)
                onSelect(soul)
              }
            }}
            className={cn(
              "group relative rounded-lg border p-3 text-left transition-all hover:border-white/20",
              selectedId === soul.id
                ? "bg-primary/5"
                : "border-border"
            )}
            style={selectedId === soul.id ? { borderColor: accentColor } : undefined}
          >
            <button
              type="button"
              title="Delete personality"
              onClick={(e) => {
                e.stopPropagation()
                handleDeleteCustom(soul.id)
              }}
              className="text-muted-foreground hover:text-destructive absolute right-1.5 top-1.5 rounded p-0.5 opacity-0 transition-opacity group-hover:opacity-100"
            >
              <Trash2 className="size-3" />
            </button>
            <p className="text-sm font-semibold">
              {soul.name || "Untitled"}
            </p>
            <p className="text-muted-foreground text-[10px] italic">
              {soul.subtitle || "Custom"}
            </p>
            <p className="text-muted-foreground mt-1.5 text-[11px] leading-tight">
              {soul.description || "Click to edit"}
            </p>
            <div className="mt-2 flex items-center gap-1.5">
              <span className="text-muted-foreground text-[10px]">Hints</span>
              <HintIndicator total={soul.hints} accentColor={accentColor} />
            </div>
          </button>
        ))}

        {/* Create new — dashed card */}
        <button
          type="button"
          onClick={handleCreateNew}
          className="flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-muted-foreground/25 p-3 text-center transition-all hover:border-primary/50 hover:bg-primary/5"
        >
          <Plus className="text-muted-foreground size-5" aria-hidden="true" />
          <p className="text-muted-foreground text-xs">Create your own Gadfly</p>
        </button>
      </div>

      {/* Inline editor for custom soul */}
      {editingId && (() => {
        const soul = customSouls.find((s) => s.id === editingId)
        if (!soul) return null
        return (
          <div className="border-border space-y-3 rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">New Personality</p>
              <button
                type="button"
                onClick={() => {
                  if (!soul.name.trim() && !soul.prompt.trim()) {
                    handleDeleteCustom(soul.id)
                  } else {
                    setEditingId(null)
                  }
                }}
                className="text-muted-foreground hover:text-foreground"
              title="Close editor"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input
                placeholder="Name"
                value={soul.name}
                onChange={(e) => handleUpdateCustom(soul.id, { name: e.target.value })}
                className="h-8 text-sm"
              />
              <Input
                placeholder="Subtitle (e.g. The Coach)"
                value={soul.subtitle}
                onChange={(e) => handleUpdateCustom(soul.id, { subtitle: e.target.value })}
                className="h-8 text-sm"
              />
            </div>
            <Input
              placeholder="Short description"
              value={soul.description}
              onChange={(e) => handleUpdateCustom(soul.id, { description: e.target.value })}
              className="h-8 text-sm"
            />
            <Textarea
              placeholder="Describe how Gadfly should behave, talk, and question you..."
              value={soul.prompt}
              onChange={(e) => handleUpdateCustom(soul.id, { prompt: e.target.value })}
              className="min-h-[100px] text-sm"
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground text-xs">Hints</span>
                <HintSelector
                  value={soul.hints}
                  onChange={(v) => handleUpdateCustom(soul.id, { hints: v })}
                  accentColor={accentColor}
                />
                <span className="text-muted-foreground text-[11px]">{soul.hints}/5</span>
              </div>
              <Button
                size="sm"
                className="h-7 text-xs"
                disabled={!soul.name.trim() || !soul.prompt.trim()}
                onClick={() => handleSaveAndSelect(soul.id)}
              >
                Save & Select
              </Button>
            </div>
          </div>
        )
      })()}
    </div>
  )
}

export { BUILT_IN_PRESETS }
