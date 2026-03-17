import { useEffect, useState, useCallback, useRef } from 'react'
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  DragOverlay,
} from '@dnd-kit/core'
import { useTaskStore } from './store/taskStore'
import { useDailyLogStore } from './store/dailyLogStore'
import { useMemoryStore } from './store/memoryStore'
import { Task } from './types'
import Header from './components/Header'
import BacklogColumn from './components/BacklogColumn'
import TodayColumn from './components/TodayColumn'
import CalendarColumn from './components/CalendarColumn'
import MemoryPanel from './components/MemoryPanel'
import CheckInModal from './components/CheckInModal'
import CheckOutModal from './components/CheckOutModal'
import TaskCard from './components/TaskCard'

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0]
}

function getYesterdayDate(today: string): string {
  const d = new Date(today + 'T12:00:00')
  d.setDate(d.getDate() - 1)
  return d.toISOString().split('T')[0]
}

// Minimum and maximum widths for resizable columns
const BACKLOG_MIN = 220
const BACKLOG_MAX = 520
const CALENDAR_MIN = 180
const CALENDAR_MAX = 420

export default function App() {
  const today = getTodayDate()
  const yesterday = getYesterdayDate(today)

  const { tasks, fetchTasks, moveTaskToToday, moveTaskToBacklog } = useTaskStore()
  const { todayLog, showCheckIn, showCheckOut, fetchTodayLog } = useDailyLogStore()
  const { fetchMemories, togglePanel } = useMemoryStore()

  const [activeTask, setActiveTask] = useState<Task | null>(null)
  const [quickAddColumn, setQuickAddColumn] = useState<'backlog' | 'today' | null>(null)
  const [draggingOverColumn, setDraggingOverColumn] = useState<'today' | 'backlog' | null>(null)

  // Resizable sidebar widths
  const [backlogWidth, setBacklogWidth] = useState(320)
  const [calendarWidth, setCalendarWidth] = useState(280)
  const isResizingRef = useRef(false)

  // Load data on mount
  useEffect(() => {
    fetchTasks()
    fetchTodayLog(today)
    fetchMemories()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard shortcuts
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Ignore if typing in an input
    const target = e.target as HTMLElement
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
      return
    }

    switch (e.key.toLowerCase()) {
      case 'm':
        e.preventDefault()
        togglePanel()
        break
      case 'n':
        e.preventDefault()
        setQuickAddColumn(prev => prev ? null : 'backlog')
        break
      case 'escape':
        setQuickAddColumn(null)
        break
    }
  }, [togglePanel])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  // Separate tasks by column
  const backlogTasks = tasks.filter(t => !t.planned_date || t.planned_date !== today)
    .filter(t => t.planned_date !== today)
  const todayTasks = tasks.filter(t => t.planned_date === today)

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  )

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find(t => t.id === event.active.id)
    if (task) setActiveTask(task)
  }

  const handleDragOver = (event: DragOverEvent) => {
    const { over } = event
    if (!over) {
      setDraggingOverColumn(null)
      return
    }
    const overId = over.id as string
    if (overId === 'today') {
      setDraggingOverColumn('today')
    } else if (overId === 'backlog') {
      setDraggingOverColumn('backlog')
    } else {
      const overTask = tasks.find(t => t.id === overId)
      if (overTask) {
        setDraggingOverColumn(overTask.planned_date === today ? 'today' : 'backlog')
      } else {
        setDraggingOverColumn(null)
      }
    }
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveTask(null)
    setDraggingOverColumn(null)
    const { active, over } = event

    if (!over) return

    const taskId = active.id as string
    const overId = over.id as string

    // Dragging over a column
    if (overId === 'today') {
      const task = tasks.find(t => t.id === taskId)
      if (task && task.planned_date !== today) {
        await moveTaskToToday(taskId, today)
      }
      return
    }

    if (overId === 'backlog') {
      const task = tasks.find(t => t.id === taskId)
      if (task && task.planned_date === today) {
        await moveTaskToBacklog(taskId)
      }
      return
    }

    // Dragging over another task card
    const overTask = tasks.find(t => t.id === overId)
    if (!overTask) return

    const draggedTask = tasks.find(t => t.id === taskId)
    if (!draggedTask) return

    // Cross-column drag
    if (draggedTask.planned_date !== overTask.planned_date) {
      if (overTask.planned_date === today) {
        await moveTaskToToday(taskId, today)
      } else {
        await moveTaskToBacklog(taskId)
      }
    }
    // Same-column reorder — could implement ordering here
  }

  // Resize handler factory
  const startResize = (
    e: React.MouseEvent,
    currentWidth: number,
    setWidth: (w: number) => void,
    min: number,
    max: number,
    direction: 'right' | 'left' = 'right'
  ) => {
    e.preventDefault()
    isResizingRef.current = true
    const startX = e.clientX
    const startWidth = currentWidth

    const onMouseMove = (e: MouseEvent) => {
      const delta = direction === 'right'
        ? e.clientX - startX
        : startX - e.clientX
      setWidth(Math.max(min, Math.min(max, startWidth + delta)))
    }
    const onMouseUp = () => {
      isResizingRef.current = false
      document.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('mouseup', onMouseUp)
    }
    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('mouseup', onMouseUp)
  }

  // Compute which column a cross-column drag is targeting
  const isTodayDropTarget = !!activeTask &&
    activeTask.planned_date !== today &&
    draggingOverColumn === 'today'

  const isBacklogDropTarget = !!activeTask &&
    activeTask.planned_date === today &&
    draggingOverColumn === 'backlog'

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      <Header date={today} todayLog={todayLog} />

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          {/* Three column layout — flex with resizable sidebars */}
          <div className="flex-1 flex overflow-hidden">
            {/* Backlog */}
            <div
              style={{ width: backlogWidth, minWidth: BACKLOG_MIN, maxWidth: BACKLOG_MAX }}
              className="flex-shrink-0 border-r border-gray-800 p-4 overflow-hidden flex flex-col"
            >
              <BacklogColumn
                tasks={backlogTasks}
                quickAddActive={quickAddColumn === 'backlog'}
                onQuickAddFocus={() => setQuickAddColumn('backlog')}
                isDropTarget={isBacklogDropTarget}
              />
            </div>

            {/* Backlog resize handle */}
            <div
              className="w-1 flex-shrink-0 cursor-col-resize hover:bg-indigo-500/40 active:bg-indigo-500/60 transition-colors"
              onMouseDown={e => startResize(e, backlogWidth, setBacklogWidth, BACKLOG_MIN, BACKLOG_MAX, 'right')}
              title="Drag to resize"
            />

            {/* Today */}
            <div className="flex-1 border-r border-gray-800 p-4 overflow-hidden flex flex-col">
              <TodayColumn
                tasks={todayTasks}
                date={today}
                intention={todayLog?.intention ?? null}
                quickAddActive={quickAddColumn === 'today'}
                isDropTarget={isTodayDropTarget}
              />
            </div>

            {/* Calendar resize handle */}
            <div
              className="w-1 flex-shrink-0 cursor-col-resize hover:bg-indigo-500/40 active:bg-indigo-500/60 transition-colors"
              onMouseDown={e => startResize(e, calendarWidth, setCalendarWidth, CALENDAR_MIN, CALENDAR_MAX, 'left')}
              title="Drag to resize"
            />

            {/* Calendar */}
            <div
              style={{ width: calendarWidth, minWidth: CALENDAR_MIN, maxWidth: CALENDAR_MAX }}
              className="flex-shrink-0 p-4 overflow-hidden flex flex-col"
            >
              <CalendarColumn />
            </div>
          </div>

          {/* Drag overlay */}
          <DragOverlay>
            {activeTask ? (
              <div className="opacity-95 rotate-1 shadow-2xl">
                <TaskCard task={activeTask} isDragging />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>

        {/* Memory panel */}
        <MemoryPanel yesterdayDate={yesterday} />
      </div>

      {/* Modals */}
      {showCheckIn && (
        <CheckInModal date={today} yesterdayDate={yesterday} />
      )}
      {showCheckOut && (
        <CheckOutModal date={today} />
      )}

      {/* Keyboard shortcuts hint */}
      <div className="fixed bottom-4 left-4 flex gap-2 opacity-30 hover:opacity-60 transition-opacity">
        <kbd className="text-[10px] text-gray-400 bg-gray-800 border border-gray-700 rounded px-1.5 py-0.5">N</kbd>
        <span className="text-[10px] text-gray-500">new task</span>
        <span className="text-[10px] text-gray-600">·</span>
        <kbd className="text-[10px] text-gray-400 bg-gray-800 border border-gray-700 rounded px-1.5 py-0.5">M</kbd>
        <span className="text-[10px] text-gray-500">memory</span>
      </div>
    </div>
  )
}
