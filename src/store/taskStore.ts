import { create } from 'zustand'
import { Task, CreateTaskInput, UpdateTaskInput } from '../types'

interface TaskStore {
  tasks: Task[]
  loading: boolean
  error: string | null
  fetchTasks: () => Promise<void>
  createTask: (input: CreateTaskInput) => Promise<Task>
  updateTask: (id: string, input: UpdateTaskInput) => Promise<Task>
  deleteTask: (id: string) => Promise<void>
  moveTaskToToday: (id: string, date: string) => Promise<Task>
  moveTaskToBacklog: (id: string) => Promise<Task>
  toggleTaskStatus: (task: Task) => Promise<Task>
}

const API = '/api'

export const useTaskStore = create<TaskStore>((set, get) => ({
  tasks: [],
  loading: false,
  error: null,

  fetchTasks: async () => {
    set({ loading: true, error: null })
    try {
      const res = await fetch(`${API}/tasks`)
      if (!res.ok) throw new Error('Failed to fetch tasks')
      const tasks: Task[] = await res.json()
      set({ tasks, loading: false })
    } catch (err) {
      set({ error: String(err), loading: false })
    }
  },

  createTask: async (input: CreateTaskInput) => {
    const res = await fetch(`${API}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    if (!res.ok) throw new Error('Failed to create task')
    const task: Task = await res.json()
    set(state => ({ tasks: [...state.tasks, task] }))
    return task
  },

  updateTask: async (id: string, input: UpdateTaskInput) => {
    const res = await fetch(`${API}/tasks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    if (!res.ok) throw new Error('Failed to update task')
    const updated: Task = await res.json()
    set(state => ({
      tasks: state.tasks.map(t => t.id === id ? updated : t),
    }))
    return updated
  },

  deleteTask: async (id: string) => {
    const res = await fetch(`${API}/tasks/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete task')
    set(state => ({ tasks: state.tasks.filter(t => t.id !== id) }))
  },

  moveTaskToToday: async (id: string, date: string) => {
    return get().updateTask(id, { planned_date: date, status: 'planned' })
  },

  moveTaskToBacklog: async (id: string) => {
    return get().updateTask(id, { planned_date: null, status: 'backlog' })
  },

  toggleTaskStatus: async (task: Task) => {
    const nextStatus: Record<string, Task['status']> = {
      backlog: 'planned',
      planned: 'in_progress',
      in_progress: 'done',
      done: 'planned',
      cancelled: 'backlog',
    }
    const newStatus = nextStatus[task.status] || 'planned'
    return get().updateTask(task.id, { status: newStatus })
  },
}))
