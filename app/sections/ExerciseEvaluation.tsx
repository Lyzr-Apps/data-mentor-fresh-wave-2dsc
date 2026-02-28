'use client'

import React from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { FaArrowLeft, FaCheck, FaInfoCircle, FaArrowRight, FaRedo, FaCode } from 'react-icons/fa'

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

interface EvaluationResult {
  overall_assessment: string
  score: number
  strengths: string[]
  improvements: string[]
  recommendation: string
  detailed_feedback: string
}

interface ExerciseEvaluationProps {
  module: Module | undefined
  exerciseFromTutor: string
  evaluation: EvaluationResult | null
  loading: boolean
  error: string | null
  onSubmit: (submission: string) => void
  onNextModule: () => void
  onRevisitLesson: () => void
  onBack: () => void
}

function formatInline(text: string): React.ReactNode {
  const codePattern = /`([^`]+)`/g
  const parts: React.ReactNode[] = []
  let lastIdx = 0
  let match: RegExpExecArray | null = null

  const codeMatches: { idx: number; end: number; code: string }[] = []
  while ((match = codePattern.exec(text)) !== null) {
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

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-green-700 border-green-300 bg-green-50'
  if (score >= 60) return 'text-amber-700 border-amber-300 bg-amber-50'
  return 'text-red-700 border-red-300 bg-red-50'
}

export default function ExerciseEvaluation({
  module,
  exerciseFromTutor,
  evaluation,
  loading,
  error,
  onSubmit,
  onNextModule,
  onRevisitLesson,
  onBack,
}: ExerciseEvaluationProps) {
  const [submission, setSubmission] = React.useState('')

  const exerciseText = exerciseFromTutor || module?.exercisePrompt || ''

  const handleSubmit = () => {
    if (!submission.trim() || loading) return
    onSubmit(submission)
  }

  const handleTryAgain = () => {
    setSubmission('')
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
      {/* Header */}
      <div className="border-b border-border p-6 bg-card">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="text-muted-foreground hover:text-foreground transition-colors">
            <FaArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="font-serif font-bold text-xl tracking-tight">
              Exercise Evaluation
            </h2>
            <p className="text-sm text-muted-foreground font-sans">
              {module.title}
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 h-full">
          {/* Left: Submission */}
          <div className="border-r border-border p-6 flex flex-col">
            {/* Exercise Prompt */}
            <Card className="border border-border shadow-none rounded-none mb-6">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <FaCode className="w-4 h-4 text-foreground" />
                  <CardTitle className="font-serif font-semibold text-sm tracking-tight">
                    Exercise Prompt
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-foreground font-sans leading-relaxed">
                  {renderMarkdown(exerciseText)}
                </div>
              </CardContent>
            </Card>

            {/* Submission Area */}
            <div className="flex-1 flex flex-col">
              <label className="text-sm font-semibold font-sans mb-2 text-foreground">
                Your Submission
              </label>
              <Textarea
                value={submission}
                onChange={(e) => setSubmission(e.target.value)}
                placeholder="Write your solution here. You can include code, explanations, and SQL queries..."
                className="flex-1 min-h-[200px] rounded-none shadow-none font-mono text-sm resize-none"
              />
              <Button
                onClick={handleSubmit}
                disabled={loading || !submission.trim()}
                className="mt-4 rounded-none shadow-none font-sans w-full"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Evaluating...
                  </span>
                ) : (
                  'Evaluate My Work'
                )}
              </Button>
            </div>
          </div>

          {/* Right: Feedback */}
          <div className="p-6 overflow-y-auto">
            {!evaluation && !loading && !error && (
              <div className="h-full flex items-center justify-center">
                <div className="text-center max-w-sm">
                  <FaCode className="w-10 h-10 text-muted-foreground/30 mx-auto mb-4" />
                  <p className="text-muted-foreground font-sans text-sm leading-relaxed">
                    Submit your exercise solution to receive detailed feedback, scoring, and personalized recommendations.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 p-4 mb-4">
                <p className="text-sm text-red-700 font-sans">{error}</p>
              </div>
            )}

            {evaluation && (
              <div className="space-y-6">
                {/* Score */}
                <div className="flex items-center gap-6">
                  <div className={`w-20 h-20 flex items-center justify-center border-2 ${getScoreColor(evaluation.score ?? 0)}`}>
                    <span className="text-2xl font-bold font-serif">
                      {evaluation.score ?? 0}
                    </span>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-serif font-bold text-lg tracking-tight mb-1">
                      Score
                    </h3>
                    <p className="text-sm text-muted-foreground font-sans">
                      {(evaluation.score ?? 0) >= 80 ? 'Excellent work!' : (evaluation.score ?? 0) >= 60 ? 'Good attempt, room to improve.' : 'Needs more practice.'}
                    </p>
                  </div>
                </div>

                {/* Overall Assessment */}
                {evaluation.overall_assessment && (
                  <div>
                    <h4 className="font-serif font-semibold text-sm mb-2 uppercase tracking-wider text-muted-foreground">
                      Overall Assessment
                    </h4>
                    <div className="text-sm font-sans leading-relaxed text-foreground">
                      {renderMarkdown(evaluation.overall_assessment)}
                    </div>
                  </div>
                )}

                {/* Strengths */}
                {Array.isArray(evaluation.strengths) && evaluation.strengths.length > 0 && (
                  <div>
                    <h4 className="font-serif font-semibold text-sm mb-2 uppercase tracking-wider text-muted-foreground">
                      Strengths
                    </h4>
                    <ul className="space-y-2">
                      {evaluation.strengths.map((s, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <FaCheck className="w-3.5 h-3.5 text-green-600 mt-0.5 flex-shrink-0" />
                          <span className="text-sm font-sans leading-relaxed">{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Improvements */}
                {Array.isArray(evaluation.improvements) && evaluation.improvements.length > 0 && (
                  <div>
                    <h4 className="font-serif font-semibold text-sm mb-2 uppercase tracking-wider text-muted-foreground">
                      Areas for Improvement
                    </h4>
                    <ul className="space-y-2">
                      {evaluation.improvements.map((imp, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <FaInfoCircle className="w-3.5 h-3.5 text-amber-600 mt-0.5 flex-shrink-0" />
                          <span className="text-sm font-sans leading-relaxed">{imp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Detailed Feedback */}
                {evaluation.detailed_feedback && (
                  <div>
                    <h4 className="font-serif font-semibold text-sm mb-2 uppercase tracking-wider text-muted-foreground">
                      Detailed Feedback
                    </h4>
                    <div className="text-foreground">
                      {renderMarkdown(evaluation.detailed_feedback)}
                    </div>
                  </div>
                )}

                {/* Recommendation Banner */}
                {evaluation.recommendation && (
                  <div className={`p-4 border ${evaluation.recommendation === 'advance' ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
                    <p className={`font-serif font-bold text-base mb-1 ${evaluation.recommendation === 'advance' ? 'text-green-800' : 'text-amber-800'}`}>
                      {evaluation.recommendation === 'advance' ? 'Ready to Advance!' : 'Review Recommended'}
                    </p>
                    <p className={`text-sm font-sans ${evaluation.recommendation === 'advance' ? 'text-green-700' : 'text-amber-700'}`}>
                      {evaluation.recommendation === 'advance'
                        ? 'Great job! You have demonstrated strong understanding of this topic.'
                        : 'Consider revisiting the lesson material to strengthen your understanding.'}
                    </p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-3 pt-2">
                  {evaluation.recommendation === 'advance' && (
                    <Button onClick={onNextModule} className="rounded-none shadow-none font-sans">
                      Next Module
                      <FaArrowRight className="ml-2 w-3 h-3" />
                    </Button>
                  )}
                  {evaluation.recommendation === 'revisit' && (
                    <Button onClick={onRevisitLesson} variant="outline" className="rounded-none shadow-none font-sans">
                      Revisit Lesson
                    </Button>
                  )}
                  <Button onClick={handleTryAgain} variant="outline" className="rounded-none shadow-none font-sans">
                    <FaRedo className="mr-2 w-3 h-3" />
                    Try Again
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
