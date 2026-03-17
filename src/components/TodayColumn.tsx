import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Task } from '../types'
import TaskCard from './TaskCard'
import QuickAddInput from './QuickAddInput'

interface TodayColumnProps {
  tasks: Task[]
  date: string
  intention: string | null
  quickAddActive?: boolean
  isDropTarget?: boolean
}

export default function TodayColumn({ tasks, date, intention, quickAddActive, isDropTarget }: TodayColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: 'today' })

  const doneTasks = tasks.filter(t => t.status === 'done')
  const activeTasks = tasks.filter(t => t.status !== 'done' && t.status !== 'cancelled')
  const cancelledTasks = tasks.filter(t => t.status === 'cancelled')

  const totalEstimate = tasks.reduce((sum, t) => sum + (t.time_estimate || 0), 0)
  const completedEstimate = doneTasks.reduce((sum, t) => sum + (t.time_estimate || 0), 0)

  function formatMinutes(mins: number): string {
    if (mins === 0) return ''
    if (mins < 60) return `${mins}m`
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return m > 0 ? `${h}h ${m}m` : `${h}h`
  }

  return (
    <div className="flex flex-col h-full">
      {/* Column header */}
      <div className="flex items-center justify-between mb-1 px-1">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold tracking-widest text-gray-400 uppercase">Today</h2>
          {tasks.length > 0 && (
            <span className="text-xs bg-gray-700 text-gray-400 rounded-full px-1.5 py-0.5 min-w-[20px] text-center">
              {doneTasks.length}/{tasks.length}
            </span>
          )}
        </div>
        {totalEstimate > 0 && (
          <span className="text-xs text-gray-500">
            {completedEstimate > 0 ? `${formatMinutes(completedEstimate)} / ` : ''}
            {formatMinutes(totalEstimate)}
          </span>
        )}
      </div>

      {/* Intention */}
      {intention && (
        <div className="mb-3 px-2 py-2 bg-indigo-900/20 border border-indigo-800/30 rounded-lg">
          <p className="text-xs text-indigo-300 italic">"{intention}"</p>
        </div>
      )}

      {/* Progress bar */}
      {tasks.length > 0 && (
        <div className="mb-3 px-1">
          <div className="h-1 bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 rounded-full transition-all duration-500"
              style={{ width: `${(doneTasks.length / tasks.length) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Quick add */}
      <div className="mb-3 px-1">
        <QuickAddInput
          defaultValues={{ status: 'planned', planned_date: date }}
          placeholder="Add to today... (N)"
          autoFocus={quickAddActive}
        />
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        className={`flex-1 overflow-y-auto space-y-2 rounded-lg transition-colors min-h-[120px] pr-1 ${
          (isOver || isDropTarget) ? 'bg-indigo-900/10 ring-1 ring-indigo-700' : ''
        }`}
      >
        <SortableContext
          items={[...activeTasks, ...doneTasks, ...cancelledTasks].map(t => t.id)}
          strategy={verticalListSortingStrategy}
        >
          {/* Active tasks */}
          {activeTasks.map(task => (
            <TaskCard key={task.id} task={task} />
          ))}

          {/* Drop hint */}
          {(isOver || isDropTarget) && activeTasks.length === 0 && (
            <div className="flex items-center justify-center h-16 border-2 border-dashed border-indigo-700 rounded-lg text-indigo-400 text-xs">
              Drop here to plan for today
            </div>
          )}

          {/* Done tasks */}
          {doneTasks.length > 0 && (
            <div className="mt-3">
              <div className="text-xs text-gray-600 mb-2 px-1">Done ({doneTasks.length})</div>
              {doneTasks.map(task => (
                <TaskCard key={task.id} task={task} />
              ))}
            </div>
          )}
        </SortableContext>

        {tasks.length === 0 && !isOver && (
          <div className="flex flex-col items-center justify-center h-32 text-gray-600 text-sm">
            <span className="text-2xl mb-2">→</span>
            <span>Drag tasks here to plan your day</span>
          </div>
        )}
      </div>
    </div>
  )
}
