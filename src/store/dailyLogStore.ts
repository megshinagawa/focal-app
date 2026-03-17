import { create } from 'zustand'
import { DailyLog } from '../types'

interface DailyLogStore {
  todayLog: DailyLog | null
  yesterdayLog: DailyLog | null
  loading: boolean
  showCheckIn: boolean
  showCheckOut: boolean
  fetchLog: (date: string) => Promise<DailyLog>
  fetchTodayLog: (date: string) => Promise<void>
  checkIn: (date: string, intention: string, rolloverTaskIds: string[]) => Promise<void>
  checkOut: (date: string, data: {
    reflection_well: string
    reflection_blocked: string
    reflection_carry: string
    mood_rating: number | null
  }) => Promise<void>
  setShowCheckIn: (show: boolean) => void
  setShowCheckOut: (show: boolean) => void
}

const API = '/api'

function getYesterdayDate(date: string): string {
  const d = new Date(date + 'T12:00:00')
  d.setDate(d.getDate() - 1)
  return d.toISOString().split('T')[0]
}

export const useDailyLogStore = create<DailyLogStore>((set) => ({
  todayLog: null,
  yesterdayLog: null,
  loading: false,
  showCheckIn: false,
  showCheckOut: false,

  fetchLog: async (date: string) => {
    const res = await fetch(`${API}/daily-log/${date}`)
    if (!res.ok) throw new Error('Failed to fetch log')
    return res.json()
  },

  fetchTodayLog: async (date: string) => {
    set({ loading: true })
    try {
      const [todayLog, yesterdayLog] = await Promise.all([
        fetch(`${API}/daily-log/${date}`).then(r => r.json()),
        fetch(`${API}/daily-log/${getYesterdayDate(date)}`).then(r => r.json()),
      ])
      set({
        todayLog,
        yesterdayLog,
        loading: false,
        // Auto-show check-in if not checked in today
        showCheckIn: !todayLog.checked_in_at,
      })
    } catch {
      set({ loading: false })
    }
  },

  checkIn: async (date: string, intention: string, rolloverTaskIds: string[]) => {
    const res = await fetch(`${API}/daily-log/${date}/checkin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ intention, rollover_task_ids: rolloverTaskIds }),
    })
    if (!res.ok) throw new Error('Failed to check in')
    const log = await res.json()
    set({ todayLog: log, showCheckIn: false })
  },

  checkOut: async (date: string, data) => {
    const res = await fetch(`${API}/daily-log/${date}/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to check out')
    const log = await res.json()
    set({ todayLog: log, showCheckOut: false })
  },

  setShowCheckIn: (show: boolean) => set({ showCheckIn: show }),
  setShowCheckOut: (show: boolean) => set({ showCheckOut: show }),
}))
