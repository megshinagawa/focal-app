import { useDailyLogStore } from '../store/dailyLogStore'
import { useMemoryStore } from '../store/memoryStore'
import { DailyLog } from '../types'

interface HeaderProps {
  date: string
  todayLog: DailyLog | null
}

export default function Header({ date, todayLog }: HeaderProps) {
  const { setShowCheckIn, setShowCheckOut } = useDailyLogStore()
  const { togglePanel, panelOpen } = useMemoryStore()

  const isCheckedIn = !!todayLog?.checked_in_at
  const isCheckedOut = !!todayLog?.checked_out_at

  const formattedDate = new Date(date + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <header className="flex items-center justify-between px-6 py-3 border-b border-gray-800 bg-gray-900/80 backdrop-blur-sm sticky top-0 z-30">
      {/* Left: Logo + date */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-indigo-600 flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="7" cy="7" r="5" stroke="white" strokeWidth="1.5" />
              <circle cx="7" cy="7" r="2" fill="white" />
            </svg>
          </div>
          <span className="font-semibold text-white text-sm tracking-tight">Focal</span>
        </div>
        <div className="h-4 w-px bg-gray-700" />
        <span className="text-sm text-gray-400">{formattedDate}</span>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* Memory toggle */}
        <button
          onClick={togglePanel}
          className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border transition-all ${
            panelOpen
              ? 'border-indigo-600 bg-indigo-900/30 text-indigo-300'
              : 'border-gray-700 text-gray-500 hover:text-gray-300 hover:border-gray-600'
          }`}
          title="Toggle memory panel (M)"
        >
          <span>📌</span>
          <span>Memory</span>
          <kbd className="text-[9px] text-current opacity-50 border border-current rounded px-0.5">M</kbd>
        </button>

        <div className="h-4 w-px bg-gray-700" />

        {/* Check In */}
        <button
          onClick={() => setShowCheckIn(true)}
          disabled={isCheckedIn}
          className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border font-medium transition-all ${
            isCheckedIn
              ? 'border-gray-700 text-gray-600 cursor-not-allowed'
              : 'border-green-700 bg-green-900/20 text-green-400 hover:bg-green-900/40 hover:border-green-600'
          }`}
          title={isCheckedIn ? `Checked in at ${new Date(todayLog!.checked_in_at!).toLocaleTimeString()}` : 'Check in for today'}
        >
          {isCheckedIn ? (
            <>
              <span>✓</span>
              <span>Checked In</span>
            </>
          ) : (
            <>
              <span>☀</span>
              <span>Check In</span>
            </>
          )}
        </button>

        {/* Check Out */}
        <button
          onClick={() => setShowCheckOut(true)}
          disabled={isCheckedOut}
          className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border font-medium transition-all ${
            isCheckedOut
              ? 'border-gray-700 text-gray-600 cursor-not-allowed'
              : isCheckedIn
                ? 'border-purple-700 bg-purple-900/20 text-purple-400 hover:bg-purple-900/40 hover:border-purple-600'
                : 'border-gray-700 text-gray-600 cursor-not-allowed'
          }`}
          title={
            isCheckedOut
              ? `Checked out at ${new Date(todayLog!.checked_out_at!).toLocaleTimeString()}`
              : isCheckedIn
                ? 'Check out for today'
                : 'Check in first'
          }
        >
          {isCheckedOut ? (
            <>
              <span>✓</span>
              <span>Checked Out</span>
            </>
          ) : (
            <>
              <span>🌙</span>
              <span>Check Out</span>
            </>
          )}
        </button>
      </div>
    </header>
  )
}
