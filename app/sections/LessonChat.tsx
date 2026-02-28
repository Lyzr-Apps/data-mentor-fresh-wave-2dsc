'use client'

import React, { useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Textarea } from '@/components/ui/textarea'
import { FaArrowLeft, FaPaperPlane, FaCode } from 'react-icons/fa'

interface Module {
  id: string
  title: string
  description: string
  duration: string
  track: 'data-analysis' | 'data-engineering'
  order: number
  objectives: string[]
  exercisePrompt: string
}

interface TutorResponse {
  message: string
  topic: string
  exercise: string
  key_concepts: string[]
  follow_up_questions: string[]
}

interface ChatMessage {
  role: 'user' | 'tutor'
  content: string
  tutorData?: TutorResponse
}

interface LessonChatProps {
  module: Module | undefined
  messages: ChatMessage[]
  loading: boolean
  error: string | null
  hasExercise: boolean
  onSendMessage: (text: string) => void
  onGoToExercise: () => void
  onBack: () => void
}

function formatInline(text: string): React.ReactNode {
  const codePattern = /`([^`]+)`/g
  const parts: React.ReactNode[] = []
  let lastIdx = 0
  let match: RegExpExecArray | null = null

  const textForCode = text
  const codeMatches: { idx: number; end: number; code: string }[] = []
  while ((match = codePattern.exec(textForCode)) !== null) {
    codeMatches.push({ idx: match.index, end: match.index + match[0].length, code: match[1] })
  }

  if (codeMatches.length === 0) {
    const boldParts = text.split(/\*\*(.*?)\*\*/g)
    if (boldParts.length === 1) return text
    return boldParts.map((part, i) =>
      i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
    )
  }

  codeMatches.forEach((cm, ci) => {
    if (cm.idx > lastIdx) {
      const segment = text.slice(lastIdx, cm.idx)
      const boldParts = segment.split(/\*\*(.*?)\*\*/g)
      boldParts.forEach((part, i) => {
        if (i % 2 === 1) {
          parts.push(<strong key={`b-${ci}-${i}`} className="font-semibold">{part}</strong>)
        } else if (part) {
          parts.push(part)
        }
      })
    }
    parts.push(
      <code key={`c-${ci}`} className="px-1.5 py-0.5 bg-secondary font-mono text-sm">{cm.code}</code>
    )
    lastIdx = cm.end
  })

  if (lastIdx < text.length) {
    const segment = text.slice(lastIdx)
    const boldParts = segment.split(/\*\*(.*?)\*\*/g)
    boldParts.forEach((part, i) => {
      if (i % 2 === 1) {
        parts.push(<strong key={`e-${i}`} className="font-semibold">{part}</strong>)
      } else if (part) {
        parts.push(part)
      }
    })
  }

  return parts
}

function renderMarkdown(text: string): React.ReactNode {
  if (!text) return null

  const blocks: React.ReactNode[] = []
  const lines = text.split('\n')
  let inCodeBlock = false
  let codeLines: string[] = []
  let codeBlockKey = 0

  lines.forEach((line, i) => {
    if (line.startsWith('```')) {
      if (inCodeBlock) {
        blocks.push(
          <pre key={`code-${codeBlockKey}`} className="bg-secondary p-4 font-mono text-sm overflow-x-auto border border-border my-2">
            <code>{codeLines.join('\n')}</code>
          </pre>
        )
        codeLines = []
        codeBlockKey++
        inCodeBlock = false
      } else {
        inCodeBlock = true
      }
      return
    }

    if (inCodeBlock) {
      codeLines.push(line)
      return
    }

    if (line.startsWith('### ')) {
      blocks.push(<h4 key={i} className="font-serif font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>)
    } else if (line.startsWith('## ')) {
      blocks.push(<h3 key={i} className="font-serif font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>)
    } else if (line.startsWith('# ')) {
      blocks.push(<h2 key={i} className="font-serif font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>)
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      blocks.push(<li key={i} className="ml-4 list-disc text-sm font-sans leading-relaxed">{formatInline(line.slice(2))}</li>)
    } else if (/^\d+\.\s/.test(line)) {
      blocks.push(<li key={i} className="ml-4 list-decimal text-sm font-sans leading-relaxed">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>)
    } else if (!line.trim()) {
      blocks.push(<div key={i} className="h-2" />)
    } else {
      blocks.push(<p key={i} className="text-sm font-sans leading-relaxed">{formatInline(line)}</p>)
    }
  })

  if (inCodeBlock && codeLines.length > 0) {
    blocks.push(
      <pre key={`code-${codeBlockKey}`} className="bg-secondary p-4 font-mono text-sm overflow-x-auto border border-border my-2">
        <code>{codeLines.join('\n')}</code>
      </pre>
    )
  }

  return <div className="space-y-1">{blocks}</div>
}

export default function LessonChat({
  module,
  messages,
  loading,
  error,
  hasExercise,
  onSendMessage,
  onGoToExercise,
  onBack,
}: LessonChatProps) {
  const [input, setInput] = React.useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, loading])

  const handleSend = () => {
    const trimmed = input.trim()
    if (!trimmed || loading) return
    onSendMessage(trimmed)
    setInput('')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  if (!module) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-muted-foreground font-sans">No module selected.</p>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Module Header */}
      <div className="border-b border-border p-6 bg-card">
        <div className="flex items-center gap-4 mb-3">
          <button onClick={onBack} className="text-muted-foreground hover:text-foreground transition-colors">
            <FaArrowLeft className="w-4 h-4" />
          </button>
          <h2 className="font-serif font-bold text-xl tracking-tight">
            {module.title}
          </h2>
          <Badge variant="outline" className="rounded-none text-xs font-sans ml-auto">
            {module.track === 'data-analysis' ? 'Analysis' : 'Engineering'}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2 ml-8">
          {module.objectives.map((obj, i) => (
            <span key={i} className="text-xs text-muted-foreground font-sans bg-secondary px-2 py-1">
              {obj}
            </span>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] ${msg.role === 'user' ? 'bg-primary text-primary-foreground p-4' : 'bg-card border border-border p-5'}`}>
              {msg.role === 'tutor' && msg.tutorData ? (
                <div className="space-y-4">
                  {msg.tutorData.topic && (
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider font-sans">
                      {msg.tutorData.topic}
                    </p>
                  )}
                  <div className="text-foreground">
                    {renderMarkdown(msg.tutorData.message || msg.content)}
                  </div>

                  {Array.isArray(msg.tutorData.key_concepts) && msg.tutorData.key_concepts.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border">
                      {msg.tutorData.key_concepts.map((concept, ci) => (
                        <Badge key={ci} variant="secondary" className="rounded-none text-xs font-sans font-normal">
                          {concept}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {msg.tutorData.exercise && msg.tutorData.exercise.trim() !== '' && (
                    <Card className="border border-border shadow-none rounded-none bg-secondary/50 mt-3">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <FaCode className="w-3.5 h-3.5 text-foreground" />
                          <span className="text-xs font-semibold uppercase tracking-wider font-sans">
                            Exercise
                          </span>
                        </div>
                        <div className="text-sm font-sans leading-relaxed">
                          {renderMarkdown(msg.tutorData.exercise)}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {Array.isArray(msg.tutorData.follow_up_questions) && msg.tutorData.follow_up_questions.length > 0 && (
                    <div className="space-y-1.5 pt-2">
                      <p className="text-xs text-muted-foreground font-sans font-semibold">
                        Suggested questions:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {msg.tutorData.follow_up_questions.map((q, qi) => (
                          <button
                            key={qi}
                            onClick={() => {
                              if (!loading) onSendMessage(q)
                            }}
                            className="text-xs font-sans px-3 py-1.5 border border-border hover:bg-secondary transition-colors text-left"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className={`text-sm font-sans leading-relaxed ${msg.role === 'user' ? '' : 'text-foreground'}`}>
                  {msg.content}
                </p>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-card border border-border p-5 max-w-[80%]">
              <div className="flex items-center gap-3">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span className="text-sm text-muted-foreground font-sans">
                  Tutor is thinking...
                </span>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="flex justify-center">
            <div className="bg-red-50 border border-red-200 p-4 max-w-md">
              <p className="text-sm text-red-700 font-sans">{error}</p>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="border-t border-border p-4 bg-card">
        <div className="flex items-end gap-3">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question or respond to the tutor..."
            className="rounded-none shadow-none resize-none font-sans text-sm min-h-[44px] max-h-[120px]"
            rows={1}
          />
          <div className="flex gap-2">
            <Button
              onClick={handleSend}
              disabled={loading || !input.trim()}
              className="rounded-none shadow-none"
              size="sm"
            >
              <FaPaperPlane className="w-3.5 h-3.5" />
            </Button>
            {hasExercise && (
              <Button
                onClick={onGoToExercise}
                variant="outline"
                className="rounded-none shadow-none font-sans text-xs whitespace-nowrap"
                size="sm"
              >
                <FaCode className="w-3 h-3 mr-1.5" />
                Go to Exercise
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
