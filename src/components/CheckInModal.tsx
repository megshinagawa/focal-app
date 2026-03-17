import { useState, useEffect } from 'react'
import { useDailyLogStore } from '../store/dailyLogStore'
import { useTaskStore } from '../store/taskStore'
import { Task } from '../types'

interface CheckInModalProps {
  date: string
  yesterdayDate: string
}

type RolloverChoice = 'rollover' | 'cancel' | 'skip'

export default function CheckInModal({ date, yesterdayDate }: CheckInModalProps) {
  const { checkIn, setShowCheckIn } = useDailyLogStore()
  const { tasks, fetchTasks } = useTaskStore()
  const [intention, setIntention] = useState('')
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState<'rollover' | 'intention'>('rollover')

  // Tasks from yesterday that weren't completed
  const incompleteTasks = tasks.filter(
    t => t.planned_date === yesterdayDate && (t.status === 'planned' || t.status === 'in_progress')
  )

  const [choices, setChoices] = useState<Record<string, RolloverChoice>>(() => {
    const initial: Record<string, RolloverChoice> = {}
    incompleteTasks.forEach(t => { initial[t.id] = 'rollover' })
    return initial
  })

  useEffect(() => {
    fetchTasks()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Re-init choices when tasks load
  useEffect(() => {
    const initial: Record<string, RolloverChoice> = {}
    incompleteTasks.forEach(t => {
      if (!choices[t.id]) initial[t.id] = 'rollover'
    })
    if (Object.keys(initial).length > 0) {
      setChoices(prev => ({ ...initial, ...prev }))
    }
  }, [tasks]) // eslint-disable-line react-hooks/exhaustive-deps

  const setChoice = (id: string, choice: RolloverChoice) => {
    setChoices(prev => ({ ...prev, [id]: choice }))
  }

  const handleCheckIn = async () => {
    setLoading(true)
    try {
      const rolloverIds = incompleteTasks
        .filter(t => choices[t.id] === 'rollover')
        .map(t => t.id)

      // Cancel tasks that were marked for cancellation
      const cancelIds = incompleteTasks
        .filter(t => choices[t.id] === 'cancel')
        .map(t => t.id)

      // We'll handle cancellation through the task store
      const { updateTask } = useTaskStore.getState()
      await Promise.all(cancelIds.map(id => updateTask(id, { status: 'cancelled' })))

      await checkIn(date, intention, rolloverIds)
      await fetchTasks()
    } catch (err) {
      console.error('Check-in failed:', err)
    } finally {
      setLoading(false)
    }
  }

  const statusBadge = (t: Task) => {
    const colors: Record<string, string> = {
      planned: 'bg-blue-900/50 text-blue-300',
      in_progress: 'bg-yellow-900/50 text-yellow-300',
    }
    return (
      <span className={`text-xs px-1.5 py-0.5 rounded ${colors[t.status] || ''}`}>
        {t.status.replace('_', ' ')}
      </span>
    )
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-lg">
        {/* Header */}
        <div className="p-6 border-b border-gray-700">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-sm">☀</div>
            <h2 className="text-lg font-semibold text-white">Good morning</h2>
          </div>
          <p className="text-sm text-gray-400">
            {new Date(date + 'T12:00:00').toLocaleDateString('en-US', {
              weekday: 'long', month: 'long', day: 'numeric'
            })}
          </p>
        </div>

        <div className="p-6 space-y-6">
          {step === 'rollover' ? (
            <>
              {incompleteTasks.length > 0 ? (
                <div>
                  <h3 className="text-sm font-medium text-gray-200 mb-1">
                    Unfinished from yesterday
                  </h3>
                  <p className="text-xs text-gray-500 mb-3">
                    {incompleteTasks.length} task{incompleteTasks.length !== 1 ? 's' : ''} not completed. What should we do?
                  </p>
                  <div className="space-y-2">
                    {incompleteTasks.map(task => (
                      <div
                        key={task.id}
                        className="flex items-center gap-3 p-3 bg-gray-800 rounded-lg border border-gray-700"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-200 truncate">{task.title}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            {statusBadge(task)}
                            {task.time_estimate && (
                              <span className="text-xs text-gray-600">{task.time_estimate}m</span>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          {([
                            { key: 'rollover', label: 'Roll over', activeClass: 'bg-indigo-600 text-white' },
                            { key: 'skip', label: 'Skip', activeClass: 'bg-gray-600 text-white' },
                            { key: 'cancel', label: 'Cancel', activeClass: 'bg-red-900/60 text-red-300' },
                          ] as const).map(opt => (
                            <button
                              key={opt.key}
                              onClick={() => setChoice(task.id, opt.key)}
                              className={`text-xs px-2 py-1 rounded transition-colors ${
                                choices[task.id] === opt.key
                                  ? opt.activeClass
                                  : 'text-gray-500 hover:text-gray-300 bg-gray-700'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <div className="text-3xl mb-2">✨</div>
                  <p className="text-sm text-gray-400">Clean slate — no unfinished tasks from yesterday!</p>
                </div>
              )}

              <button
                onClick={() => setStep('intention')}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium py-2.5 rounded-lg transition-colors"
              >
                Continue →
              </button>
            </>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-200 mb-2">
                  What's the most important thing to finish today?
                </label>
                <textarea
                  autoFocus
                  className="w-full bg-gray-800 text-white text-sm rounded-lg px-3 py-2.5 outline-none border border-gray-600 focus:border-indigo-500 resize-none transition-colors"
                  rows={3}
                  placeholder="Optional intention for the day..."
                  value={intention}
                  onChange={e => setIntention(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                      handleCheckIn()
                    }
                  }}
                />
                <p className="text-xs text-gray-600 mt-1">Press ⌘Enter to check in</p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep('rollover')}
                  className="flex-1 text-gray-400 hover:text-gray-200 text-sm py-2.5 rounded-lg border border-gray-700 hover:border-gray-600 transition-colors"
                >
                  ← Back
                </button>
                <button
                  onClick={handleCheckIn}
                  disabled={loading}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-lg transition-colors"
                >
                  {loading ? 'Checking in...' : 'Start the day ☀'}
                </button>
              </div>
            </>
          )}
        </div>

        {/* Skip */}
        <div className="px-6 pb-4">
          <button
            onClick={() => setShowCheckIn(false)}
            className="w-full text-xs text-gray-600 hover:text-gray-500 transition-colors py-1"
          >
            Skip check-in for now
          </button>
        </div>
      </div>
    </div>
  )
}
