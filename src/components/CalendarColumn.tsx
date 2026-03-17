
const HOURS = Array.from({ length: 15 }, (_, i) => i + 7) // 7am to 9pm

function formatHour(h: number): string {
  if (h === 12) return '12 PM'
  if (h > 12) return `${h - 12} PM`
  return `${h} AM`
}

export default function CalendarColumn() {
  const now = new Date()
  const currentHour = now.getHours()
  const currentMinute = now.getMinutes()

  return (
    <div className="flex flex-col h-full">
      {/* Column header */}
      <div className="flex items-center justify-between mb-3 px-1">
        <h2 className="text-xs font-semibold tracking-widest text-gray-400 uppercase">Calendar</h2>
        <span className="text-xs text-gray-600">Coming soon</span>
      </div>

      {/* Time grid */}
      <div className="flex-1 overflow-y-auto relative">
        {HOURS.map(hour => {
          const isCurrentHour = hour === currentHour

          return (
            <div key={hour} className="flex items-start gap-2 group" style={{ minHeight: '40px' }}>
              <span className={`text-[10px] w-10 text-right shrink-0 transition-colors ${
                isCurrentHour ? 'text-indigo-400 font-medium' : 'text-gray-700'
              }`}>
                {formatHour(hour)}
              </span>
              <div className={`flex-1 border-t transition-colors ${
                isCurrentHour ? 'border-indigo-500' : 'border-gray-800'
              } relative`}>
                {isCurrentHour && (
                  <div
                    className="absolute -top-1 left-0 w-2 h-2 rounded-full bg-indigo-500"
                    style={{ top: `${(currentMinute / 60) * 40}px` }}
                  />
                )}
              </div>
            </div>
          )
        })}

        {/* Placeholder message */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <div className="bg-gray-800/80 rounded-xl px-4 py-5 text-center max-w-[160px] backdrop-blur-sm border border-gray-700/50">
            <div className="text-2xl mb-2">📅</div>
            <p className="text-xs text-gray-400 leading-relaxed">
              Google Calendar integration coming in Phase 2
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
