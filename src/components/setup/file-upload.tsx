"use client"

import { useCallback, useState } from "react"
import { Upload, X } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const FILE_TYPE_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  pptx: { bg: "bg-orange-500/15", text: "text-orange-400", label: "PPTX" },
  ppt:  { bg: "bg-orange-500/15", text: "text-orange-400", label: "PPT" },
  docx: { bg: "bg-blue-500/15",   text: "text-blue-400",   label: "DOCX" },
  doc:  { bg: "bg-blue-500/15",   text: "text-blue-400",   label: "DOC" },
  pdf:  { bg: "bg-red-500/15",    text: "text-red-400",    label: "PDF" },
  txt:  { bg: "bg-zinc-500/15",   text: "text-zinc-400",   label: "TXT" },
}

export type UploadedFileInfo = {
  name: string
  size: number
  file: File
}

interface FileUploadProps {
  label: string
  description: string
  accept: string
  optional?: boolean
  files: UploadedFileInfo[]
  onFilesChange: (files: UploadedFileInfo[]) => void
  className?: string
}

export function FileUpload({
  label,
  description,
  accept,
  optional,
  files,
  onFilesChange,
  className,
}: FileUploadProps) {
  const [dragOver, setDragOver] = useState(false)

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(false)
      const dropped = Array.from(e.dataTransfer.files).map((f) => ({
        name: f.name,
        size: f.size,
        file: f,
      }))
      onFilesChange([...files, ...dropped])
    },
    [files, onFilesChange]
  )

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!e.target.files) return
      const selected = Array.from(e.target.files).map((f) => ({
        name: f.name,
        size: f.size,
        file: f,
      }))
      onFilesChange([...files, ...selected])
      e.target.value = ""
    },
    [files, onFilesChange]
  )

  const removeFile = useCallback(
    (index: number) => {
      onFilesChange(files.filter((_, i) => i !== index))
    },
    [files, onFilesChange]
  )

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium">{label}</label>
        {optional && (
          <Badge variant="outline" className="text-xs">
            Optional
          </Badge>
        )}
      </div>
      <Card
        className={cn(
          "relative cursor-pointer border-2 border-dashed p-6 transition-colors",
          dragOver
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25 hover:border-muted-foreground/50"
        )}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() =>
          document.getElementById(`file-input-${label}`)?.click()
        }
      >
        <input
          id={`file-input-${label}`}
          type="file"
          accept={accept}
          multiple
          className="hidden"
          onChange={handleFileSelect}
        />
        <div className="flex flex-col items-center gap-2 text-center">
          <Upload className="text-muted-foreground size-8" />
          <p className="text-muted-foreground text-sm">{description}</p>
          <p className="text-muted-foreground/60 text-xs">
            Drag & drop or click to browse
          </p>
        </div>
      </Card>

      {files.length > 0 && (
        <div className="space-y-1">
          {files.map((file, i) => {
            const ext = file.name.split(".").pop()?.toLowerCase() ?? ""
            const typeConfig = FILE_TYPE_COLORS[ext] ?? { bg: "bg-muted", text: "text-muted-foreground", label: ext.toUpperCase() }

            return (
              <div
                key={`${file.name}-${i}`}
                className="bg-muted/50 flex items-center gap-2.5 rounded-md px-3 py-2"
              >
                <div
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded",
                    typeConfig.bg
                  )}
                >
                  <span className={cn("text-[9px] font-bold tracking-wide", typeConfig.text)}>
                    {typeConfig.label}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{file.name}</p>
                  <p className="text-muted-foreground text-[11px]">
                    {formatSize(file.size)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-6 shrink-0"
                  onClick={(e) => {
                    e.stopPropagation()
                    removeFile(i)
                  }}
                >
                  <X className="size-3" />
                </Button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
