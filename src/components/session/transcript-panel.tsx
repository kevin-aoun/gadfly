"use client"

import type { TranscriptMessage } from "@/lib/types"
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ui/conversation"
import { Message, MessageContent } from "@/components/ui/message"
import { cn } from "@/lib/utils"

interface TranscriptPanelProps {
  messages: TranscriptMessage[]
  visible: boolean
  className?: string
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, "0")}`
}

export function TranscriptPanel({
  messages,
  visible,
  className,
}: TranscriptPanelProps) {
  if (!visible) return null

  return (
    <div
      className={cn(
        "border-border bg-card flex min-h-0 flex-col overflow-hidden rounded-lg border",
        className
      )}
    >
      <div className="border-border shrink-0 border-b px-4 py-2">
        <h3 className="text-sm font-medium">Transcript</h3>
      </div>
      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="space-y-0">
          {messages.map((msg, i) => (
            <Message
              key={i}
              from={msg.role === "ai" ? "assistant" : "user"}
              className="animate-in fade-in slide-in-from-bottom-2 duration-300"
            >
              <MessageContent variant="flat">
                <p>{msg.content}</p>
                <span className="text-[10px] opacity-50">
                  {formatTime(msg.timestamp)}
                </span>
              </MessageContent>
            </Message>
          ))}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
    </div>
  )
}
