import { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Task } from '../types'
import TaskCard from './TaskCard'
import QuickAddInput from './QuickAddInput'

interface BacklogColumnProps {
  tasks: Task[]
  onQuickAddFocus?: () => void
  quickAddActive?: boolean
  isDropTarget?: boolean
}

export default function BacklogColumn({ tasks, quickAddActive, isDropTarget }: BacklogColumnProps) {
  const [filter, setFilter] = useState<'all' | 'backlog' | 'done' | 'cancelled'>('all')

  const { setNodeRef, isOver } = useDroppable({ id: 'backlog' })

  const filteredTasks = tasks.filter(t => {
    if (filter === 'all') return t.status !== 'done' && t.status !== 'cancelled'
    return t.status === filter
  })

  const backlogCount = tasks.filter(t => t.status !== 'done' && t.status !== 'cancelled').length

  return (
    <div className="flex flex-col h-full">
      {/* Column header */}
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold tracking-widest text-gray-400 uppercase">Backlog</h2>
          {backlogCount > 0 && (
            <span className="text-xs bg-gray-700 text-gray-400 rounded-full px-1.5 py-0.5 min-w-[20px] text-center">
              {backlogCount}
            </span>
          )}
        </div>
        <div className="flex gap-1">
          {(['all', 'done', 'cancelled'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`text-xs px-1.5 py-0.5 rounded transition-colors ${
                filter === f
                  ? 'bg-gray-700 text-gray-200'
                  : 'text-gray-600 hover:text-gray-400'
              }`}
            >
              {f === 'all' ? 'Active' : f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Quick add */}
      <div className="mb-3 px-1">
        <QuickAddInput
          defaultValues={{ status: 'backlog', planned_date: null }}
          placeholder="Add to backlog... (N)"
          autoFocus={quickAddActive}
        />
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        className={`flex-1 overflow-y-auto space-y-2 rounded-lg transition-colors min-h-[60px] pr-1 ${
          (isOver || isDropTarget) ? 'bg-gray-700/30 ring-1 ring-gray-600' : ''
        }`}
      >
        <SortableContext items={filteredTasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          {filteredTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-gray-600 text-sm">
              {filter === 'all' ? (
                <>
                  <span className="text-2xl mb-2">✓</span>
                  <span>Backlog is clear</span>
                </>
              ) : (
                <span>No {filter} tasks</span>
              )}
            </div>
          ) : (
            filteredTasks.map(task => (
              <TaskCard key={task.id} task={task} />
            ))
          )}
        </SortableContext>

        {/* Drop hint */}
        {(isOver || isDropTarget) && (
          <div className="flex items-center justify-center h-12 border-2 border-dashed border-gray-600 rounded-lg text-gray-500 text-xs">
            Drop here to move to backlog
          </div>
        )}
      </div>
    </div>
  )
}
