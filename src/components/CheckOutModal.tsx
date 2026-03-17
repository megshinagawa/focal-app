import { useState } from 'react'
import { useDailyLogStore } from '../store/dailyLogStore'
import { useTaskStore } from '../store/taskStore'

interface CheckOutModalProps {
  date: string
}

const MOOD_LABELS = ['', 'Rough', 'Below avg', 'Okay', 'Good', 'Great']
const MOOD_COLORS = ['', 'text-red-400', 'text-orange-400', 'text-yellow-400', 'text-green-400', 'text-emerald-400']

export default function CheckOutModal({ date }: CheckOutModalProps) {
  const { checkOut, setShowCheckOut } = useDailyLogStore()
  const { tasks } = useTaskStore()
  const [reflectionWell, setReflectionWell] = useState('')
  const [reflectionBlocked, setReflectionBlocked] = useState('')
  const [reflectionCarry, setReflectionCarry] = useState('')
  const [moodRating, setMoodRating] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)

  const todayTasks = tasks.filter(t => t.planned_date === date)
  const doneTasks = todayTasks.filter(t => t.status === 'done')
  const incompleteTasks = todayTasks.filter(t => t.status !== 'done' && t.status !== 'cancelled')
  const totalEstimate = todayTasks.reduce((sum, t) => sum + (t.time_estimate || 0), 0)
  const completedEstimate = doneTasks.reduce((sum, t) => sum + (t.time_estimate || 0), 0)

  function formatMinutes(mins: number): string {
    if (mins === 0) return '0m'
    if (mins < 60) return `${mins}m`
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return m > 0 ? `${h}h ${m}m` : `${h}h`
  }

  const handleCheckOut = async () => {
    setLoading(true)
    try {
      await checkOut(date, {
        reflection_well: reflectionWell,
        reflection_blocked: reflectionBlocked,
        reflection_carry: reflectionCarry,
        mood_rating: moodRating,
      })
    } catch (err) {
      console.error('Check-out failed:', err)
    } finally {
      setLoading(false)
    }
  }

  const completionPct = todayTasks.length > 0
    ? Math.round((doneTasks.length / todayTasks.length) * 100)
    : 0

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-700 sticky top-0 bg-gray-900 rounded-t-2xl">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center text-sm">🌙</div>
            <h2 className="text-lg font-semibold text-white">End of day</h2>
          </div>
          <p className="text-sm text-gray-400">
            {new Date(date + 'T12:00:00').toLocaleDateString('en-US', {
              weekday: 'long', month: 'long', day: 'numeric'
            })}
          </p>
        </div>

        <div className="p-6 space-y-6">
          {/* Day summary */}
          <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Today's Summary</h3>
            <div className="grid grid-cols-3 gap-3 text-center mb-3">
              <div>
                <div className="text-2xl font-bold text-white">{doneTasks.length}</div>
                <div className="text-xs text-gray-500">Completed</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-white">{incompleteTasks.length}</div>
                <div className="text-xs text-gray-500">Incomplete</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-white">{completionPct}%</div>
                <div className="text-xs text-gray-500">Done</div>
              </div>
            </div>
            {/* Progress bar */}
            <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 rounded-full transition-all"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            {totalEstimate > 0 && (
              <p className="text-xs text-gray-500 mt-2 text-center">
                {formatMinutes(completedEstimate)} completed of {formatMinutes(totalEstimate)} estimated
              </p>
            )}
          </div>

          {/* Incomplete tasks carry-over preview */}
          {incompleteTasks.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Incomplete ({incompleteTasks.length})
              </h3>
              <div className="space-y-1">
                {incompleteTasks.map(task => (
                  <div key={task.id} className="flex items-center gap-2 text-sm text-gray-400 py-1">
                    <span className="text-gray-600">◐</span>
                    <span className="truncate">{task.title}</span>
                    {task.time_estimate && (
                      <span className="text-xs text-gray-600 ml-auto shrink-0">{task.time_estimate}m</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reflection fields */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-200 mb-1.5">
                What went well? ✨
              </label>
              <textarea
                className="w-full bg-gray-800 text-white text-sm rounded-lg px-3 py-2.5 outline-none border border-gray-600 focus:border-indigo-500 resize-none transition-colors"
                rows={2}
                placeholder="Wins, progress, things you're proud of..."
                value={reflectionWell}
                onChange={e => setReflectionWell(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-200 mb-1.5">
                What got in the way? 🚧
              </label>
              <textarea
                className="w-full bg-gray-800 text-white text-sm rounded-lg px-3 py-2.5 outline-none border border-gray-600 focus:border-indigo-500 resize-none transition-colors"
                rows={2}
                placeholder="Blockers, distractions, surprises..."
                value={reflectionBlocked}
                onChange={e => setReflectionBlocked(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-200 mb-1.5">
                What carries over? →
              </label>
              <textarea
                className="w-full bg-gray-800 text-white text-sm rounded-lg px-3 py-2.5 outline-none border border-gray-600 focus:border-indigo-500 resize-none transition-colors"
                rows={2}
                placeholder="Tasks for tomorrow, open loops, follow-ups..."
                value={reflectionCarry}
                onChange={e => setReflectionCarry(e.target.value)}
              />
            </div>
          </div>

          {/* Mood rating */}
          <div>
            <label className="block text-sm font-medium text-gray-200 mb-2">
              How was the day?
            </label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map(n => (
                <button
                  key={n}
                  onClick={() => setMoodRating(moodRating === n ? null : n)}
                  className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-all ${
                    moodRating === n
                      ? `border-current ${MOOD_COLORS[n]} bg-gray-700`
                      : 'border-gray-700 text-gray-600 hover:border-gray-600 hover:text-gray-400'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            {moodRating && (
              <p className={`text-xs text-center mt-1 ${MOOD_COLORS[moodRating]}`}>
                {MOOD_LABELS[moodRating]}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={() => setShowCheckOut(false)}
              className="flex-1 text-gray-400 hover:text-gray-200 text-sm py-2.5 rounded-lg border border-gray-700 hover:border-gray-600 transition-colors"
            >
              Not yet
            </button>
            <button
              onClick={handleCheckOut}
              disabled={loading}
              className="flex-1 bg-purple-700 hover:bg-purple-600 disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-lg transition-colors"
            >
              {loading ? 'Saving...' : 'Wrap up the day 🌙'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
