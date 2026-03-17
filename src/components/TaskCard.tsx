import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Task } from '../types'
import { useTaskStore } from '../store/taskStore'

interface TaskCardProps {
  task: Task
  isDragging?: boolean
}

const STATUS_ICONS: Record<string, string> = {
  backlog: '○',
  planned: '◐',
  in_progress: '●',
  done: '✓',
  cancelled: '✗',
}

const LABEL_COLORS: Record<string, string> = {
  work: 'bg-blue-900/50 text-blue-300',
  health: 'bg-green-900/50 text-green-300',
  personal: 'bg-purple-900/50 text-purple-300',
  learning: 'bg-yellow-900/50 text-yellow-300',
  default: 'bg-indigo-900/50 text-indigo-300',
}

function formatMinutes(mins: number | null): string {
  if (!mins) return ''
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m > 0 ? `${h}h${m}m` : `${h}h`
}

export default function TaskCard({ task, isDragging }: TaskCardProps) {
  const { updateTask, deleteTask, toggleTaskStatus } = useTaskStore()
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(task.title)
  const [expanded, setExpanded] = useState(false)
  const [editNotes, setEditNotes] = useState(task.notes || '')
  const [editEstimate, setEditEstimate] = useState(task.time_estimate?.toString() || '')
  const [editActual, setEditActual] = useState(task.time_actual?.toString() || '')
  const [editLabel, setEditLabel] = useState(task.label || '')
  const [editDeadline, setEditDeadline] = useState(task.deadline || '')
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging,
  } = useSortable({ id: task.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const isActuallyDragging = isDragging || isSortableDragging

  const handleTitleSave = async () => {
    if (editTitle.trim() && editTitle !== task.title) {
      await updateTask(task.id, { title: editTitle.trim() })
    }
    setIsEditing(false)
  }

  const handleDetailsSave = async () => {
    const updates: Partial<Task> = {}
    const estimateNum = parseInt(editEstimate)
    const actualNum = parseInt(editActual)
    if (editEstimate && !isNaN(estimateNum)) updates.time_estimate = estimateNum
    else if (!editEstimate) updates.time_estimate = null
    if (editActual && !isNaN(actualNum)) updates.time_actual = actualNum
    else if (!editActual) updates.time_actual = null
    if (editNotes !== task.notes) updates.notes = editNotes || null
    if (editLabel !== (task.label || '')) updates.label = editLabel || null
    if (editDeadline !== (task.deadline || '')) updates.deadline = editDeadline || null

    if (Object.keys(updates).length > 0) {
      await updateTask(task.id, updates)
    }
    setExpanded(false)
  }

  const handleCancelTask = async () => {
    await updateTask(task.id, { status: 'cancelled' })
    setExpanded(false)
  }

  const handleDiscardEdits = () => {
    setEditNotes(task.notes || '')
    setEditEstimate(task.time_estimate?.toString() || '')
    setEditActual(task.time_actual?.toString() || '')
    setEditLabel(task.label || '')
    setEditDeadline(task.deadline || '')
    setExpanded(false)
  }

  const labelColorClass = task.label
    ? (LABEL_COLORS[task.label] || LABEL_COLORS.default)
    : ''

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative rounded-lg border transition-all duration-150 ${
        isActuallyDragging
          ? 'border-indigo-500 bg-gray-800 shadow-lg shadow-indigo-500/20 opacity-90 scale-[1.02]'
          : 'border-gray-700 bg-gray-800/60 hover:border-gray-600 hover:bg-gray-800'
      } ${task.status === 'done' ? 'opacity-60' : ''}`}
    >
      {/* Main row — click anywhere (not a button) to expand */}
      <div
        className="flex items-start gap-2 p-3 cursor-pointer"
        onClick={() => setExpanded(prev => !prev)}
      >
        {/* Drag handle */}
        <button
          {...attributes}
          {...listeners}
          onClick={e => e.stopPropagation()}
          className="mt-0.5 cursor-grab active:cursor-grabbing text-gray-600 hover:text-gray-400 transition-colors touch-none"
          title="Drag to move"
        >
          <svg width="12" height="16" viewBox="0 0 12 16" fill="currentColor">
            <circle cx="4" cy="4" r="1.5" />
            <circle cx="8" cy="4" r="1.5" />
            <circle cx="4" cy="8" r="1.5" />
            <circle cx="8" cy="8" r="1.5" />
            <circle cx="4" cy="12" r="1.5" />
            <circle cx="8" cy="12" r="1.5" />
          </svg>
        </button>

        {/* Status toggle — no color differentiation */}
        <button
          onClick={e => { e.stopPropagation(); toggleTaskStatus(task) }}
          className="mt-0.5 text-lg leading-none text-gray-400 hover:text-gray-200 transition-colors shrink-0 hover:scale-110"
          title={`Status: ${task.status} (click to cycle)`}
        >
          {STATUS_ICONS[task.status]}
        </button>

        {/* Title area — stopPropagation so clicking title does inline edit, not expand */}
        <div className="flex-1 min-w-0" onClick={e => e.stopPropagation()}>
          {isEditing ? (
            <input
              autoFocus
              className="w-full bg-gray-700 text-white text-sm rounded px-2 py-0.5 outline-none border border-indigo-500"
              value={editTitle}
              onChange={e => setEditTitle(e.target.value)}
              onBlur={handleTitleSave}
              onKeyDown={e => {
                if (e.key === 'Enter') handleTitleSave()
                if (e.key === 'Escape') {
                  setEditTitle(task.title)
                  setIsEditing(false)
                }
              }}
            />
          ) : (
            <span
              className={`block text-sm cursor-pointer hover:text-white transition-colors truncate ${
                task.status === 'done' ? 'line-through text-gray-500' : 'text-gray-200'
              }`}
              onClick={e => { e.stopPropagation(); setIsEditing(true) }}
              title={task.title}
            >
              {task.title}
            </span>
          )}

          {/* Meta row */}
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            {task.label && (
              <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${labelColorClass}`}>
                {task.label}
              </span>
            )}
            {task.time_estimate && (
              <span className="text-xs text-gray-500">
                est: {formatMinutes(task.time_estimate)}
              </span>
            )}
            {task.time_actual && (
              <span className="text-xs text-gray-500">
                actual: {formatMinutes(task.time_actual)}
              </span>
            )}
            {task.deadline && (
              <span className="text-xs text-gray-500">
                due {task.deadline}
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div
          className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
          onClick={e => e.stopPropagation()}
        >
          <button
            onClick={() => setExpanded(prev => !prev)}
            className="text-gray-500 hover:text-gray-300 transition-colors p-0.5 rounded"
            title="Expand details"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
              {expanded
                ? <path d="M3 9l4-4 4 4" />
                : <path d="M3 5l4 4 4-4" />
              }
            </svg>
          </button>
          {showDeleteConfirm ? (
            <div className="flex items-center gap-1">
              <button
                onClick={() => deleteTask(task.id)}
                className="text-xs text-red-400 hover:text-red-300 px-1"
              >
                Yes
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="text-xs text-gray-500 hover:text-gray-300 px-1"
              >
                No
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="text-gray-600 hover:text-red-400 transition-colors p-0.5 rounded"
              title="Delete task"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M2 4h10M5 4V2h4v2M6 7v4M8 7v4M3 4l1 8h6l1-8" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="px-3 pb-3 border-t border-gray-700/50 mt-1 pt-2 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Estimate (min)</label>
              <input
                className="w-full bg-gray-700 text-white text-xs rounded px-2 py-1 outline-none border border-gray-600 focus:border-indigo-500"
                type="number"
                placeholder="e.g. 30"
                value={editEstimate}
                onChange={e => setEditEstimate(e.target.value)}
                onKeyDown={e => { if (e.key === 'Escape') handleDiscardEdits() }}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Actual (min)</label>
              <input
                className="w-full bg-gray-700 text-white text-xs rounded px-2 py-1 outline-none border border-gray-600 focus:border-indigo-500"
                type="number"
                placeholder="e.g. 45"
                value={editActual}
                onChange={e => setEditActual(e.target.value)}
                onKeyDown={e => { if (e.key === 'Escape') handleDiscardEdits() }}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Label</label>
              <input
                className="w-full bg-gray-700 text-white text-xs rounded px-2 py-1 outline-none border border-gray-600 focus:border-indigo-500"
                placeholder="e.g. work"
                value={editLabel}
                onChange={e => setEditLabel(e.target.value)}
                onKeyDown={e => { if (e.key === 'Escape') handleDiscardEdits() }}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Deadline</label>
              <input
                className="w-full bg-gray-700 text-white text-xs rounded px-2 py-1 outline-none border border-gray-600 focus:border-indigo-500"
                type="date"
                value={editDeadline}
                onChange={e => setEditDeadline(e.target.value)}
                onKeyDown={e => { if (e.key === 'Escape') handleDiscardEdits() }}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Notes</label>
            <textarea
              className="w-full bg-gray-700 text-white text-xs rounded px-2 py-1 outline-none border border-gray-600 focus:border-indigo-500 resize-none"
              rows={3}
              placeholder="Add notes..."
              value={editNotes}
              onChange={e => setEditNotes(e.target.value)}
              onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); handleDiscardEdits() } }}
            />
          </div>
          <div className="flex items-center justify-between">
            {task.status !== 'cancelled' && (
              <button
                onClick={handleCancelTask}
                className="text-xs text-gray-600 hover:text-orange-400 transition-colors px-2 py-1 rounded"
                title="Mark task as cancelled"
              >
                Cancel task
              </button>
            )}
            <div className="flex gap-2 ml-auto">
              <button
                onClick={handleDiscardEdits}
                className="text-xs text-gray-500 hover:text-gray-300 px-2 py-1 rounded"
              >
                Close
              </button>
              <button
                onClick={handleDetailsSave}
                className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1 rounded transition-colors"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
