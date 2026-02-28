'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FaCheckCircle, FaLock, FaPlayCircle, FaArrowRight, FaBook, FaDatabase } from 'react-icons/fa'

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

interface DashboardProps {
  curriculum: Module[]
  completedModules: string[]
  currentModuleId: string
  moduleScores: Record<string, number>
  onStartLesson: (moduleId: string) => void
  onSelectModule: (moduleId: string) => void
}

function getModuleStatus(
  moduleId: string,
  completedModules: string[],
  curriculum: Module[],
  currentModuleId: string
): 'completed' | 'current' | 'unlocked' | 'locked' {
  if (completedModules.includes(moduleId)) return 'completed'
  if (moduleId === currentModuleId) return 'current'

  const mod = curriculum.find(m => m.id === moduleId)
  if (!mod) return 'locked'

  const trackModules = curriculum
    .filter(m => m.track === mod.track)
    .sort((a, b) => a.order - b.order)

  const idx = trackModules.findIndex(m => m.id === moduleId)
  if (idx === 0) return 'unlocked'

  const prevModule = trackModules[idx - 1]
  if (prevModule && completedModules.includes(prevModule.id)) return 'unlocked'

  return 'locked'
}

export default function Dashboard({
  curriculum,
  completedModules,
  currentModuleId,
  moduleScores,
  onStartLesson,
  onSelectModule,
}: DashboardProps) {
  const totalModules = curriculum.length
  const completedCount = completedModules.length
  const progressPercent = totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0

  const currentModule = curriculum.find(m => m.id === currentModuleId)
  const currentTrack = currentModule?.track === 'data-engineering' ? 'Data Engineering' : 'Data Analysis'

  const daModules = curriculum.filter(m => m.track === 'data-analysis').sort((a, b) => a.order - b.order)
  const deModules = curriculum.filter(m => m.track === 'data-engineering').sort((a, b) => a.order - b.order)

  const daCompleted = daModules.filter(m => completedModules.includes(m.id)).length
  const deCompleted = deModules.filter(m => completedModules.includes(m.id)).length

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto p-8 space-y-8">
        {/* Progress Summary */}
        <Card className="border border-border shadow-none rounded-none">
          <CardContent className="p-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="space-y-2">
                <h2 className="font-serif font-bold text-2xl tracking-tight">
                  Welcome Back
                </h2>
                <p className="text-muted-foreground font-sans text-sm leading-relaxed">
                  Currently on the {currentTrack} track.{' '}
                  {completedCount > 0
                    ? `You have completed ${completedCount} of ${totalModules} modules.`
                    : 'Start your first lesson to begin learning.'}
                </p>
                <div className="flex items-center gap-4 mt-3">
                  <div className="flex-1 max-w-xs h-2 bg-secondary">
                    <div
                      className="h-full bg-foreground transition-all"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold font-sans">
                    {progressPercent}%
                  </span>
                </div>
              </div>
              <Button
                onClick={() => onStartLesson(currentModuleId)}
                className="rounded-none shadow-none font-sans"
              >
                Continue Learning
                <FaArrowRight className="ml-2 w-3 h-3" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Track Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border border-border shadow-none rounded-none">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <FaBook className="w-5 h-5 text-foreground" />
                <CardTitle className="font-serif font-bold text-lg tracking-tight">
                  Data Analysis Track
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground font-sans mb-3 leading-relaxed">
                Master data analysis from spreadsheets to advanced EDA techniques.
              </p>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-1.5 bg-secondary">
                  <div
                    className="h-full bg-foreground transition-all"
                    style={{ width: `${daModules.length > 0 ? (daCompleted / daModules.length) * 100 : 0}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-muted-foreground font-sans">
                  {daCompleted}/{daModules.length}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-border shadow-none rounded-none">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <FaDatabase className="w-5 h-5 text-foreground" />
                <CardTitle className="font-serif font-bold text-lg tracking-tight">
                  Data Engineering Track
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground font-sans mb-3 leading-relaxed">
                Build robust data pipelines, warehouses, and cloud architectures.
              </p>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-1.5 bg-secondary">
                  <div
                    className="h-full bg-foreground transition-all"
                    style={{ width: `${deModules.length > 0 ? (deCompleted / deModules.length) * 100 : 0}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-muted-foreground font-sans">
                  {deCompleted}/{deModules.length}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Module Cards */}
        <div>
          <h3 className="font-serif font-bold text-xl tracking-tight mb-4">
            All Modules
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {curriculum
              .sort((a, b) => a.order - b.order)
              .map(mod => {
                const status = getModuleStatus(mod.id, completedModules, curriculum, currentModuleId)
                const score = moduleScores[mod.id]
                const isClickable = status !== 'locked'

                return (
                  <Card
                    key={mod.id}
                    className={`border border-border shadow-none rounded-none transition-colors ${isClickable ? 'cursor-pointer hover:bg-secondary/30' : 'opacity-60'}`}
                    onClick={() => isClickable && onSelectModule(mod.id)}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          {status === 'completed' && (
                            <FaCheckCircle className="w-4 h-4 text-green-600" />
                          )}
                          {status === 'current' && (
                            <FaPlayCircle className="w-4 h-4 text-blue-600" />
                          )}
                          {status === 'unlocked' && (
                            <FaPlayCircle className="w-4 h-4 text-muted-foreground" />
                          )}
                          {status === 'locked' && (
                            <FaLock className="w-4 h-4 text-muted-foreground/50" />
                          )}
                          <Badge
                            variant="outline"
                            className="rounded-none text-xs font-sans"
                          >
                            {mod.track === 'data-analysis' ? 'Analysis' : 'Engineering'}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          {typeof score === 'number' && (
                            <Badge
                              variant="secondary"
                              className="rounded-none text-xs font-sans"
                            >
                              Score: {score}
                            </Badge>
                          )}
                          <Badge
                            variant="outline"
                            className="rounded-none text-xs font-sans"
                          >
                            {mod.duration}
                          </Badge>
                        </div>
                      </div>

                      <h4 className="font-serif font-bold text-base tracking-tight mb-1">
                        {mod.title}
                      </h4>
                      <p className="text-sm text-muted-foreground font-sans leading-relaxed mb-4">
                        {mod.description}
                      </p>

                      <div className="flex items-center justify-between">
                        {status === 'completed' && (
                          <span className="text-xs font-semibold text-green-700 font-sans">
                            Completed
                          </span>
                        )}
                        {status === 'current' && (
                          <Button
                            size="sm"
                            className="rounded-none shadow-none font-sans text-xs"
                            onClick={(e) => {
                              e.stopPropagation()
                              onStartLesson(mod.id)
                            }}
                          >
                            Continue
                            <FaArrowRight className="ml-1.5 w-3 h-3" />
                          </Button>
                        )}
                        {status === 'unlocked' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="rounded-none shadow-none font-sans text-xs"
                            onClick={(e) => {
                              e.stopPropagation()
                              onStartLesson(mod.id)
                            }}
                          >
                            Start Lesson
                          </Button>
                        )}
                        {status === 'locked' && (
                          <span className="text-xs text-muted-foreground font-sans">
                            Complete previous module to unlock
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
          </div>
        </div>
      </div>
    </div>
  )
}
