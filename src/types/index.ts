export type TaskStatus = 'backlog' | 'planned' | 'in_progress' | 'done' | 'cancelled'

export interface Task {
  id: string
  title: string
  status: TaskStatus
  deadline: string | null
  time_estimate: number | null
  time_actual: number | null
  notes: string | null
  label: string | null
  planned_date: string | null
  created_at: string
  updated_at: string
}

export interface DailyLog {
  id: string | null
  date: string
  intention: string | null
  checked_in_at: string | null
  checked_out_at: string | null
  reflection_well: string | null
  reflection_blocked: string | null
  reflection_carry: string | null
  mood_rating: number | null
}

export interface Memory {
  id: string
  type: 'pinned_note' | 'reflection_export' | 'system'
  content: string
  date: string | null
  pinned: number // 0 or 1
  created_at: string
}

export interface Label {
  name: string
  color: string | null
  created_at: string
}

export type CreateTaskInput = {
  title: string
  status?: TaskStatus
  deadline?: string | null
  time_estimate?: number | null
  time_actual?: number | null
  notes?: string | null
  label?: string | null
  planned_date?: string | null
}

export type UpdateTaskInput = Partial<CreateTaskInput>
