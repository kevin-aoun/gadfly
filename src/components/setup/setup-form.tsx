"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { FileUpload, type UploadedFileInfo } from "@/components/setup/file-upload"
import { SoulPicker, BUILT_IN_PRESETS, type SoulPreset } from "@/components/setup/soul-picker"
import { HyperParamControls, DEFAULT_HYPERPARAMS, type HyperParams } from "@/components/setup/hyperparam-controls"

interface SetupFormProps {
  accentColors: [string, string]
  onAccentChange: (colors: [string, string]) => void
}

export function SetupForm({ accentColors, onAccentChange }: SetupFormProps) {
  const router = useRouter()
  const [topic, setTopic] = useState("")
  const [materials, setMaterials] = useState<UploadedFileInfo[]>([])
  const [rubricFiles, setRubricFiles] = useState<UploadedFileInfo[]>([])
  const [selectedSoul, setSelectedSoul] = useState<SoulPreset>(BUILT_IN_PRESETS[0])
  const [hyperParams, setHyperParams] = useState<HyperParams>(DEFAULT_HYPERPARAMS)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleStart = async () => {
    setLoading(true)
    setError(null)

    const sessionId = crypto.randomUUID()

    // Store soul in sessionStorage for the voice session page
    sessionStorage.setItem("gadfly-soul", selectedSoul.prompt)
    sessionStorage.setItem("gadfly-hints", String(selectedSoul.hints))
    sessionStorage.setItem("gadfly-session-id", sessionId)
    sessionStorage.setItem("gadfly-accent", JSON.stringify(accentColors))

    try {
      const formData = new FormData()
      formData.append("topic", topic.trim())
      formData.append("sessionId", sessionId)
      formData.append("soulPrompt", selectedSoul.prompt)
      formData.append("hints", String(selectedSoul.hints))

      formData.append("maxQuestions", String(hyperParams.maxQuestions))
      formData.append("bloomFocus", hyperParams.bloomFocus)
      formData.append("fileWeights", JSON.stringify(hyperParams.fileWeights))

      for (const m of materials) {
        formData.append("materials", m.file)
      }
      for (const r of rubricFiles) {
        formData.append("rubric", r.file)
      }

      const res = await fetch("/api/session/start", {
        method: "POST",
        body: formData,
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed to start session")
      }

      const data = await res.json()
      // Store checklist in sessionStorage for the session page
      sessionStorage.setItem("gadfly-checklist", JSON.stringify(data.checklist))
      sessionStorage.setItem("gadfly-tier", String(data.tier))

      const params = new URLSearchParams({ topic: topic.trim() })
      router.push(`/session?${params.toString()}`)
    } catch (err) {
      console.error("Start session error:", err)
      setError(err instanceof Error ? err.message : "Something went wrong")
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl space-y-8">
      <div className="space-y-2">
        <label htmlFor="topic" className="text-sm font-medium">
          What are you studying?
        </label>
        <Input
          id="topic"
          placeholder="e.g. Biology 101 — Midterm on Chapters 5-8"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="h-12 text-base"
        />
      </div>

      <SoulPicker
        selectedId={selectedSoul.id}
        onSelect={setSelectedSoul}
        accentColor={accentColors[0]}
      />

      <FileUpload
        label="Course Materials"
        description="Upload lecture slides (.pptx) or notes (.docx)"
        accept=".pptx,.docx"
        files={materials}
        onFilesChange={setMaterials}
      />

      <FileUpload
        label="Grading Rubric"
        description="Upload an instructor-provided rubric"
        accept=".pptx,.docx,.pdf"
        optional
        files={rubricFiles}
        onFilesChange={setRubricFiles}
      />

      <HyperParamControls
        params={hyperParams}
        onChange={setHyperParams}
        files={materials}
        accentColor={accentColors[0]}
      />

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}

      <Button
        size="lg"
        className="w-full gap-2 text-base"
        onClick={handleStart}
        disabled={!topic.trim() || loading}
      >
        {loading ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Preparing session…
          </>
        ) : (
          <>
            Start Session
            <ArrowRight className="size-4" />
          </>
        )}
      </Button>
    </div>
  )
}
