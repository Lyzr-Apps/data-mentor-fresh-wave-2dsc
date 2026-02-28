'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Switch } from '@/components/ui/switch'
import CurriculumSidebar from './sections/CurriculumSidebar'
import Dashboard from './sections/Dashboard'
import LessonChat from './sections/LessonChat'
import ExerciseEvaluation from './sections/ExerciseEvaluation'

// ---- ErrorBoundary ----
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---- Constants ----
const TUTOR_AGENT_ID = '69a27cb200b22915dd81e155'
const EVALUATOR_AGENT_ID = '69a27cb2cc44e0dcaf39e8ba'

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

interface EvaluationResult {
  overall_assessment: string
  score: number
  strengths: string[]
  improvements: string[]
  recommendation: string
  detailed_feedback: string
}

interface ProgressState {
  completedModules: string[]
  currentModuleId: string
  moduleScores: Record<string, number>
}

const CURRICULUM: Module[] = [
  { id: 'da-1', title: 'Excel & Spreadsheet Fundamentals', description: 'Master spreadsheet operations, formulas, pivot tables, and data organization techniques.', duration: '2-3 hours', track: 'data-analysis', order: 1, objectives: ['Understand spreadsheet structure and data types', 'Use formulas (SUM, VLOOKUP, IF)', 'Create pivot tables', 'Data cleaning in spreadsheets'], exercisePrompt: 'Create a sales analysis using spreadsheet formulas: Given a dataset of monthly sales for 5 products, write formulas to calculate total revenue, average monthly sales, and identify the top-performing product. Describe your approach and formulas used.' },
  { id: 'da-2', title: 'SQL Fundamentals', description: 'Learn to query databases using SQL — SELECT, JOIN, GROUP BY, and subqueries.', duration: '3-4 hours', track: 'data-analysis', order: 2, objectives: ['Write SELECT queries with WHERE clauses', 'Use JOIN to combine tables', 'Aggregate data with GROUP BY', 'Write subqueries'], exercisePrompt: 'Write SQL queries for an e-commerce database: 1) Find all customers who made purchases over $100 in the last 30 days. 2) Join the orders and products tables to show product names with order details. 3) Calculate total revenue per category using GROUP BY.' },
  { id: 'da-3', title: 'Python for Data Analysis', description: 'Use Python with pandas and NumPy for data manipulation and analysis.', duration: '4-5 hours', track: 'data-analysis', order: 3, objectives: ['Import and explore datasets with pandas', 'Clean and transform data', 'Perform numerical computations with NumPy', 'Merge and reshape DataFrames'], exercisePrompt: 'Using pandas, write Python code to: 1) Load a CSV file and display basic statistics. 2) Handle missing values by filling or dropping. 3) Create a new calculated column. 4) Group by a category and compute aggregates.' },
  { id: 'da-4', title: 'Statistics & Probability', description: 'Understand descriptive statistics, distributions, hypothesis testing, and probability.', duration: '3-4 hours', track: 'data-analysis', order: 4, objectives: ['Calculate mean, median, mode, standard deviation', 'Understand normal distribution', 'Perform hypothesis testing', 'Apply probability concepts'], exercisePrompt: 'Given a dataset of student test scores: 1) Calculate descriptive statistics. 2) Determine if the data follows a normal distribution. 3) Perform a hypothesis test to determine if a teaching method improved scores. Show your work and reasoning.' },
  { id: 'da-5', title: 'Data Visualization', description: 'Create compelling visualizations using matplotlib, seaborn, and best practices.', duration: '3-4 hours', track: 'data-analysis', order: 5, objectives: ['Choose appropriate chart types', 'Create bar, line, scatter, and pie charts', 'Apply visualization best practices', 'Tell stories with data'], exercisePrompt: "Design a visualization dashboard for a company's quarterly performance: Describe 4 different charts you would create, what data each shows, why you chose that chart type, and what insights each reveals." },
  { id: 'da-6', title: 'Exploratory Data Analysis', description: 'Master the EDA process — from initial exploration to actionable insights.', duration: '4-5 hours', track: 'data-analysis', order: 6, objectives: ['Structure an EDA workflow', 'Identify patterns and anomalies', 'Handle outliers and missing data', 'Generate hypotheses from data'], exercisePrompt: 'Perform an EDA on a housing price dataset: Describe your step-by-step approach including data exploration, identifying correlations, handling outliers, and 3 key insights you would present to stakeholders.' },
  { id: 'de-1', title: 'Database Design', description: 'Design relational databases with proper normalization, keys, and relationships.', duration: '3-4 hours', track: 'data-engineering', order: 7, objectives: ['Understand relational database concepts', 'Apply normalization (1NF, 2NF, 3NF)', 'Design entity-relationship diagrams', 'Define primary and foreign keys'], exercisePrompt: 'Design a database schema for a library management system: Include tables for books, members, loans, and authors. Show the relationships, primary keys, foreign keys, and explain your normalization decisions.' },
  { id: 'de-2', title: 'ETL Pipelines', description: 'Build Extract, Transform, Load pipelines for data processing workflows.', duration: '4-5 hours', track: 'data-engineering', order: 8, objectives: ['Understand ETL vs ELT patterns', 'Design extraction from multiple sources', 'Implement data transformations', 'Load data into target systems'], exercisePrompt: 'Design an ETL pipeline for a retail company: Extract sales data from CSV files and a REST API, transform it (clean, deduplicate, aggregate), and load into a data warehouse. Describe each step, error handling, and scheduling.' },
  { id: 'de-3', title: 'Data Warehousing', description: 'Understand data warehouse architecture, dimensional modeling, and star schemas.', duration: '3-4 hours', track: 'data-engineering', order: 9, objectives: ['Differentiate OLTP vs OLAP', 'Design star and snowflake schemas', 'Create fact and dimension tables', 'Understand slowly changing dimensions'], exercisePrompt: 'Design a star schema for an e-commerce data warehouse: Create fact tables for orders and returns, dimension tables for products, customers, time, and geography. Explain your design choices and how it supports common analytics queries.' },
  { id: 'de-4', title: 'Cloud Data Platforms', description: 'Work with cloud data services — AWS, GCP, or Azure data tools.', duration: '3-4 hours', track: 'data-engineering', order: 10, objectives: ['Understand cloud data service categories', 'Compare AWS/GCP/Azure offerings', 'Design cloud data architectures', 'Understand serverless data processing'], exercisePrompt: 'Design a cloud data architecture for a startup: Choose a cloud provider and design a data pipeline using their services. Include storage, processing, warehousing, and monitoring. Justify each service choice and estimate rough costs.' },
  { id: 'de-5', title: 'Data Modeling', description: 'Advanced data modeling techniques for analytics and operational systems.', duration: '3-4 hours', track: 'data-engineering', order: 11, objectives: ['Design conceptual, logical, and physical models', 'Apply Kimball vs Inmon methodologies', 'Model semi-structured data', 'Handle temporal data'], exercisePrompt: 'Create a data model for a healthcare system: Design models to track patients, appointments, diagnoses, and treatments. Show conceptual and logical models, handle temporal aspects (patient history), and explain your methodology choice.' },
  { id: 'de-6', title: 'Workflow Orchestration', description: 'Orchestrate data workflows with tools like Airflow and scheduling best practices.', duration: '3-4 hours', track: 'data-engineering', order: 12, objectives: ['Understand DAG-based orchestration', 'Design task dependencies', 'Implement error handling and retries', 'Monitor pipeline health'], exercisePrompt: 'Design an Airflow DAG for a daily data pipeline: Include tasks for data extraction, validation, transformation, loading, and quality checks. Define dependencies, retry policies, alerting, and SLAs. Write pseudocode for key operators.' },
]

const SAMPLE_MESSAGES: ChatMessage[] = [
  { role: 'tutor', content: '', tutorData: { message: "Welcome to **SQL Fundamentals**! SQL (Structured Query Language) is the backbone of data analysis and engineering. Let's start with the basics.\n\n## What is SQL?\n\nSQL is a declarative language used to interact with relational databases. You describe *what* you want, and the database engine figures out *how* to get it.\n\n### Key Concepts\n\n- **Tables** store data in rows and columns\n- **Queries** retrieve data using `SELECT` statements\n- **Filters** narrow results using `WHERE` clauses\n\nLet's begin with a simple query:\n\n```sql\nSELECT first_name, last_name, email\nFROM customers\nWHERE signup_date > '2024-01-01';\n```\n\nThis retrieves the name and email of all customers who signed up after January 1, 2024.", topic: 'SQL Fundamentals', exercise: '', key_concepts: ['SELECT statement', 'WHERE clause', 'Relational databases', 'Tables and rows'], follow_up_questions: ['How do JOINs work in SQL?', 'What is the difference between WHERE and HAVING?', 'Can you show me more complex queries?'] } },
  { role: 'user', content: 'How do JOINs work in SQL?' },
  { role: 'tutor', content: '', tutorData: { message: "Great question! **JOINs** are one of the most powerful features of SQL. They let you combine data from multiple tables based on related columns.\n\n## Types of JOINs\n\n- **INNER JOIN** — Returns only matching rows from both tables\n- **LEFT JOIN** — Returns all rows from the left table, plus matches from the right\n- **RIGHT JOIN** — Returns all rows from the right table, plus matches from the left\n- **FULL OUTER JOIN** — Returns all rows from both tables\n\n### Example: INNER JOIN\n\n```sql\nSELECT orders.order_id, customers.name, orders.total\nFROM orders\nINNER JOIN customers ON orders.customer_id = customers.id\nWHERE orders.total > 100;\n```\n\nThis combines the `orders` and `customers` tables, showing only orders where we have matching customer records.", topic: 'SQL JOINs', exercise: "Write a SELECT query that retrieves all customers who made a purchase in the last 30 days. Use a JOIN between the `customers` and `orders` tables.", key_concepts: ['INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL OUTER JOIN', 'Table relationships'], follow_up_questions: ['What about self-joins?', 'How do I optimize JOIN performance?', 'When should I use a subquery instead of a JOIN?'] } },
]

const SAMPLE_EVALUATION: EvaluationResult = {
  overall_assessment: 'Good attempt at the SQL query exercise with correct basic structure. You demonstrated understanding of JOIN syntax and WHERE clause filtering.',
  score: 82,
  strengths: ['Correct use of INNER JOIN syntax', 'Proper column selection from both tables', 'Good use of date filtering with WHERE clause', 'Clean and readable query formatting'],
  improvements: ['Consider using table aliases for readability (e.g., `c` for customers, `o` for orders)', 'Add an ORDER BY clause to sort results meaningfully', 'Consider adding an index hint comment for production queries'],
  recommendation: 'advance',
  detailed_feedback: "Your query correctly retrieves customer data joined with orders filtered by date. Here is an optimized version:\n\n```sql\nSELECT c.name, c.email, o.order_id, o.total\nFROM customers c\nINNER JOIN orders o ON c.id = o.customer_id\nWHERE o.order_date >= CURRENT_DATE - INTERVAL '30 days'\nORDER BY o.order_date DESC;\n```\n\nKey improvements:\n- **Aliases** (`c`, `o`) make the query more concise\n- **CURRENT_DATE** is more portable than hardcoded dates\n- **ORDER BY** provides meaningful result ordering",
}

function loadProgress(): ProgressState {
  if (typeof window === 'undefined') return { completedModules: [], currentModuleId: 'da-1', moduleScores: {} }
  try {
    const stored = localStorage.getItem('datapath-progress')
    if (stored) {
      const parsed = JSON.parse(stored)
      return {
        completedModules: Array.isArray(parsed?.completedModules) ? parsed.completedModules : [],
        currentModuleId: parsed?.currentModuleId || 'da-1',
        moduleScores: parsed?.moduleScores && typeof parsed.moduleScores === 'object' ? parsed.moduleScores : {},
      }
    }
  } catch { /* ignore */ }
  return { completedModules: [], currentModuleId: 'da-1', moduleScores: {} }
}

function saveProgress(progress: ProgressState) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem('datapath-progress', JSON.stringify(progress))
  } catch { /* ignore */ }
}

export default function Page() {
  const [view, setView] = useState<'dashboard' | 'lesson' | 'evaluation'>('dashboard')
  const [progress, setProgress] = useState<ProgressState>({ completedModules: [], currentModuleId: 'da-1', moduleScores: {} })
  const [selectedModuleId, setSelectedModuleId] = useState('da-1')
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatLoading, setChatLoading] = useState(false)
  const [chatError, setChatError] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState('')
  const [exerciseFromTutor, setExerciseFromTutor] = useState('')
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null)
  const [evalLoading, setEvalLoading] = useState(false)
  const [evalError, setEvalError] = useState<string | null>(null)
  const [sampleMode, setSampleMode] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [hasLessonStarted, setHasLessonStarted] = useState(false)

  useEffect(() => {
    setProgress(loadProgress())
  }, [])

  useEffect(() => {
    if (progress.currentModuleId) saveProgress(progress)
  }, [progress])

  const selectedModule = CURRICULUM.find(m => m.id === selectedModuleId)
  const hasExercise = chatMessages.some(m => m.tutorData?.exercise && m.tutorData.exercise.trim() !== '')

  const updateProgress = useCallback((updater: (prev: ProgressState) => ProgressState) => {
    setProgress(prev => {
      const next = updater(prev)
      saveProgress(next)
      return next
    })
  }, [])

  const handleSelectModule = useCallback((moduleId: string) => {
    setSelectedModuleId(moduleId)
    updateProgress(prev => ({ ...prev, currentModuleId: moduleId }))
  }, [updateProgress])

  const handleStartLesson = useCallback(async (moduleId: string) => {
    setSelectedModuleId(moduleId)
    updateProgress(prev => ({ ...prev, currentModuleId: moduleId }))
    setView('lesson')
    setChatMessages([])
    setChatError(null)
    setExerciseFromTutor('')
    setHasLessonStarted(false)

    const newSessionId = `session-${moduleId}-${Date.now()}`
    setSessionId(newSessionId)

    if (sampleMode) {
      setChatMessages(SAMPLE_MESSAGES)
      setExerciseFromTutor(SAMPLE_MESSAGES[2]?.tutorData?.exercise || '')
      setHasLessonStarted(true)
      return
    }

    const mod = CURRICULUM.find(m => m.id === moduleId)
    if (!mod) return

    setChatLoading(true)
    setActiveAgentId(TUTOR_AGENT_ID)
    const initMessage = `I'm starting the lesson on ${mod.title}. Learning objectives: ${mod.objectives.join(', ')}. Please begin the interactive lesson.`
    setChatMessages([{ role: 'user', content: initMessage }])

    try {
      const result = await callAIAgent(initMessage, TUTOR_AGENT_ID, { session_id: newSessionId })
      if (result.success) {
        const data = result?.response?.result
        const tutorData: TutorResponse = {
          message: data?.message || '',
          topic: data?.topic || '',
          exercise: data?.exercise || '',
          key_concepts: Array.isArray(data?.key_concepts) ? data.key_concepts : [],
          follow_up_questions: Array.isArray(data?.follow_up_questions) ? data.follow_up_questions : [],
        }
        if (tutorData.exercise) setExerciseFromTutor(tutorData.exercise)
        setChatMessages(prev => [...prev, { role: 'tutor', content: tutorData.message, tutorData }])
      } else {
        setChatError(result?.error || 'Failed to start lesson.')
      }
    } catch (err) {
      setChatError('Network error. Please try again.')
    }
    setChatLoading(false)
    setActiveAgentId(null)
    setHasLessonStarted(true)
  }, [sampleMode, updateProgress])

  const handleSendMessage = useCallback(async (text: string) => {
    if (sampleMode) return

    setChatMessages(prev => [...prev, { role: 'user', content: text }])
    setChatLoading(true)
    setChatError(null)
    setActiveAgentId(TUTOR_AGENT_ID)

    try {
      const result = await callAIAgent(text, TUTOR_AGENT_ID, { session_id: sessionId })
      if (result.success) {
        const data = result?.response?.result
        const tutorData: TutorResponse = {
          message: data?.message || '',
          topic: data?.topic || '',
          exercise: data?.exercise || '',
          key_concepts: Array.isArray(data?.key_concepts) ? data.key_concepts : [],
          follow_up_questions: Array.isArray(data?.follow_up_questions) ? data.follow_up_questions : [],
        }
        if (tutorData.exercise) setExerciseFromTutor(tutorData.exercise)
        setChatMessages(prev => [...prev, { role: 'tutor', content: tutorData.message, tutorData }])
      } else {
        setChatError(result?.error || 'Failed to get response.')
      }
    } catch {
      setChatError('Network error. Please try again.')
    }
    setChatLoading(false)
    setActiveAgentId(null)
  }, [sampleMode, sessionId])

  const handleGoToExercise = useCallback(() => {
    setView('evaluation')
    setEvaluation(sampleMode ? SAMPLE_EVALUATION : null)
    setEvalError(null)
  }, [sampleMode])

  const handleEvaluate = useCallback(async (submission: string) => {
    if (sampleMode) {
      setEvaluation(SAMPLE_EVALUATION)
      return
    }

    const mod = CURRICULUM.find(m => m.id === selectedModuleId)
    if (!mod) return

    const exerciseText = exerciseFromTutor || mod.exercisePrompt
    const evalMessage = `Module: ${mod.title}\n\nExercise: ${exerciseText}\n\nStudent Submission:\n${submission}\n\nPlease evaluate this submission.`

    setEvalLoading(true)
    setEvalError(null)
    setActiveAgentId(EVALUATOR_AGENT_ID)

    try {
      const result = await callAIAgent(evalMessage, EVALUATOR_AGENT_ID)
      if (result.success) {
        const data = result?.response?.result
        const evalResult: EvaluationResult = {
          overall_assessment: data?.overall_assessment || '',
          score: typeof data?.score === 'number' ? data.score : 0,
          strengths: Array.isArray(data?.strengths) ? data.strengths : [],
          improvements: Array.isArray(data?.improvements) ? data.improvements : [],
          recommendation: data?.recommendation || '',
          detailed_feedback: data?.detailed_feedback || '',
        }
        setEvaluation(evalResult)

        if (evalResult.score >= 80 || evalResult.recommendation === 'advance') {
          updateProgress(prev => {
            const newCompleted = prev.completedModules.includes(selectedModuleId) ? prev.completedModules : [...prev.completedModules, selectedModuleId]
            const newScores = { ...prev.moduleScores, [selectedModuleId]: Math.max(evalResult.score, prev.moduleScores[selectedModuleId] || 0) }
            return { ...prev, completedModules: newCompleted, moduleScores: newScores }
          })
        } else {
          updateProgress(prev => {
            const newScores = { ...prev.moduleScores, [selectedModuleId]: Math.max(evalResult.score, prev.moduleScores[selectedModuleId] || 0) }
            return { ...prev, moduleScores: newScores }
          })
        }
      } else {
        setEvalError(result?.error || 'Failed to evaluate submission.')
      }
    } catch {
      setEvalError('Network error. Please try again.')
    }
    setEvalLoading(false)
    setActiveAgentId(null)
  }, [sampleMode, selectedModuleId, exerciseFromTutor, updateProgress])

  const handleNextModule = useCallback(() => {
    const mod = CURRICULUM.find(m => m.id === selectedModuleId)
    if (!mod) return
    const trackModules = CURRICULUM.filter(m => m.track === mod.track).sort((a, b) => a.order - b.order)
    const idx = trackModules.findIndex(m => m.id === selectedModuleId)
    const nextMod = trackModules[idx + 1]
    if (nextMod) {
      setSelectedModuleId(nextMod.id)
      updateProgress(prev => ({ ...prev, currentModuleId: nextMod.id }))
    }
    setView('dashboard')
    setEvaluation(null)
  }, [selectedModuleId, updateProgress])

  const handleRevisitLesson = useCallback(() => {
    setView('lesson')
    setEvaluation(null)
  }, [])

  return (
    <ErrorBoundary>
      <div className="min-h-screen h-screen bg-background text-foreground flex overflow-hidden">
        {/* Sidebar */}
        <CurriculumSidebar
          curriculum={CURRICULUM}
          currentModuleId={progress.currentModuleId}
          completedModules={progress.completedModules}
          onSelectModule={(id) => {
            handleSelectModule(id)
            if (view !== 'dashboard') setView('dashboard')
          }}
          onNavigateDashboard={() => setView('dashboard')}
        />

        {/* Main Content */}
        <div className="flex-1 flex flex-col h-full">
          {/* Top Bar */}
          <div className="border-b border-border bg-card px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {view === 'dashboard' && (
                <h2 className="font-serif font-bold text-lg tracking-tight">Dashboard</h2>
              )}
              {view === 'lesson' && (
                <h2 className="font-serif font-bold text-lg tracking-tight">Lesson</h2>
              )}
              {view === 'evaluation' && (
                <h2 className="font-serif font-bold text-lg tracking-tight">Evaluation</h2>
              )}
            </div>

            <div className="flex items-center gap-4">
              {/* Sample Data Toggle */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-sans">Sample Data</span>
                <Switch
                  checked={sampleMode}
                  onCheckedChange={(checked) => {
                    setSampleMode(checked)
                    if (checked && view === 'lesson') {
                      setChatMessages(SAMPLE_MESSAGES)
                      setExerciseFromTutor(SAMPLE_MESSAGES[2]?.tutorData?.exercise || '')
                    }
                    if (checked && view === 'evaluation') {
                      setEvaluation(SAMPLE_EVALUATION)
                    }
                    if (!checked && view === 'lesson') {
                      if (!hasLessonStarted) {
                        setChatMessages([])
                        setExerciseFromTutor('')
                      }
                    }
                    if (!checked && view === 'evaluation') {
                      if (!hasLessonStarted) {
                        setEvaluation(null)
                      }
                    }
                  }}
                />
              </div>

              {/* Agent Status */}
              <div className="flex items-center gap-2 text-xs font-sans">
                <div className="flex items-center gap-1.5">
                  <div className={`w-2 h-2 rounded-full ${activeAgentId === TUTOR_AGENT_ID ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
                  <span className="text-muted-foreground">Tutor</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className={`w-2 h-2 rounded-full ${activeAgentId === EVALUATOR_AGENT_ID ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
                  <span className="text-muted-foreground">Evaluator</span>
                </div>
              </div>
            </div>
          </div>

          {/* View Content */}
          {view === 'dashboard' && (
            <Dashboard
              curriculum={CURRICULUM}
              completedModules={progress.completedModules}
              currentModuleId={progress.currentModuleId}
              moduleScores={progress.moduleScores}
              onStartLesson={handleStartLesson}
              onSelectModule={(id) => {
                handleSelectModule(id)
                handleStartLesson(id)
              }}
            />
          )}

          {view === 'lesson' && (
            <LessonChat
              module={selectedModule}
              messages={sampleMode && chatMessages.length === 0 ? SAMPLE_MESSAGES : chatMessages}
              loading={chatLoading}
              error={chatError}
              hasExercise={hasExercise || (sampleMode && SAMPLE_MESSAGES.some(m => m.tutorData?.exercise && m.tutorData.exercise.trim() !== ''))}
              onSendMessage={handleSendMessage}
              onGoToExercise={handleGoToExercise}
              onBack={() => setView('dashboard')}
            />
          )}

          {view === 'evaluation' && (
            <ExerciseEvaluation
              module={selectedModule}
              exerciseFromTutor={exerciseFromTutor}
              evaluation={sampleMode ? SAMPLE_EVALUATION : evaluation}
              loading={evalLoading}
              error={evalError}
              onSubmit={handleEvaluate}
              onNextModule={handleNextModule}
              onRevisitLesson={handleRevisitLesson}
              onBack={() => setView('lesson')}
            />
          )}
        </div>
      </div>
    </ErrorBoundary>
  )
}
