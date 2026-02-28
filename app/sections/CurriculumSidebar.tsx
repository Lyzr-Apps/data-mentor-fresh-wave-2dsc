'use client'

import React from 'react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible'
import { FaCheckCircle, FaPlayCircle, FaLock, FaChevronDown, FaChevronRight, FaBook, FaDatabase } from 'react-icons/fa'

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

interface CurriculumSidebarProps {
  curriculum: Module[]
  currentModuleId: string
  completedModules: string[]
  onSelectModule: (moduleId: string) => void
  onNavigateDashboard: () => void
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

export default function CurriculumSidebar({
  curriculum,
  currentModuleId,
  completedModules,
  onSelectModule,
  onNavigateDashboard,
}: CurriculumSidebarProps) {
  const [daOpen, setDaOpen] = React.useState(true)
  const [deOpen, setDeOpen] = React.useState(true)

  const daModules = curriculum
    .filter(m => m.track === 'data-analysis')
    .sort((a, b) => a.order - b.order)

  const deModules = curriculum
    .filter(m => m.track === 'data-engineering')
    .sort((a, b) => a.order - b.order)

  function renderStatusIcon(status: string) {
    switch (status) {
      case 'completed':
        return <FaCheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
      case 'current':
        return <FaPlayCircle className="w-4 h-4 text-blue-600 flex-shrink-0" />
      case 'unlocked':
        return <FaPlayCircle className="w-4 h-4 text-muted-foreground flex-shrink-0" />
      default:
        return <FaLock className="w-4 h-4 text-muted-foreground/50 flex-shrink-0" />
    }
  }

  function renderModuleList(modules: Module[]) {
    return (
      <div className="space-y-0.5">
        {modules.map(mod => {
          const status = getModuleStatus(mod.id, completedModules, curriculum, currentModuleId)
          const isActive = mod.id === currentModuleId
          const isClickable = status !== 'locked'

          return (
            <button
              key={mod.id}
              onClick={() => isClickable && onSelectModule(mod.id)}
              disabled={!isClickable}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${isActive ? 'bg-secondary border-l-2 border-l-[hsl(0,80%,45%)]' : 'hover:bg-secondary/50'} ${!isClickable ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              {renderStatusIcon(status)}
              <span className={`text-sm leading-snug ${isActive ? 'font-semibold text-foreground' : 'text-foreground/80'}`}>
                {mod.title}
              </span>
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div className="w-72 border-r border-border bg-card flex flex-col h-full">
      <div className="p-6 border-b border-border">
        <button
          onClick={onNavigateDashboard}
          className="cursor-pointer hover:opacity-80 transition-opacity"
        >
          <h1 className="font-serif font-bold text-2xl tracking-tight text-foreground">
            DataPath AI
          </h1>
        </button>
        <p className="text-xs text-muted-foreground mt-1 font-sans">
          Personal Data Analysis & Engineering Tutor
        </p>
      </div>

      <ScrollArea className="flex-1">
        <div className="py-4">
          <Collapsible open={daOpen} onOpenChange={setDaOpen}>
            <CollapsibleTrigger className="w-full flex items-center gap-2 px-6 py-3 text-left hover:bg-secondary/50 transition-colors">
              {daOpen ? (
                <FaChevronDown className="w-3 h-3 text-muted-foreground" />
              ) : (
                <FaChevronRight className="w-3 h-3 text-muted-foreground" />
              )}
              <FaBook className="w-4 h-4 text-foreground" />
              <span className="font-serif font-semibold text-sm tracking-tight">
                Data Analysis
              </span>
              <span className="ml-auto text-xs text-muted-foreground">
                {daModules.filter(m => completedModules.includes(m.id)).length}/{daModules.length}
              </span>
            </CollapsibleTrigger>
            <CollapsibleContent>
              {renderModuleList(daModules)}
            </CollapsibleContent>
          </Collapsible>

          <Collapsible open={deOpen} onOpenChange={setDeOpen}>
            <CollapsibleTrigger className="w-full flex items-center gap-2 px-6 py-3 text-left hover:bg-secondary/50 transition-colors border-t border-border">
              {deOpen ? (
                <FaChevronDown className="w-3 h-3 text-muted-foreground" />
              ) : (
                <FaChevronRight className="w-3 h-3 text-muted-foreground" />
              )}
              <FaDatabase className="w-4 h-4 text-foreground" />
              <span className="font-serif font-semibold text-sm tracking-tight">
                Data Engineering
              </span>
              <span className="ml-auto text-xs text-muted-foreground">
                {deModules.filter(m => completedModules.includes(m.id)).length}/{deModules.length}
              </span>
            </CollapsibleTrigger>
            <CollapsibleContent>
              {renderModuleList(deModules)}
            </CollapsibleContent>
          </Collapsible>
        </div>
      </ScrollArea>

      <div className="p-4 border-t border-border">
        <div className="text-xs text-muted-foreground font-sans">
          <span className="font-semibold text-foreground">
            {completedModules.length}
          </span>{' '}
          of {curriculum.length} modules completed
        </div>
        <div className="mt-2 h-1.5 bg-secondary w-full">
          <div
            className="h-full bg-foreground transition-all"
            style={{
              width: `${curriculum.length > 0 ? (completedModules.length / curriculum.length) * 100 : 0}%`,
            }}
          />
        </div>
      </div>
    </div>
  )
}
