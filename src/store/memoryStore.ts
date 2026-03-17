import { create } from 'zustand'
import { Memory } from '../types'

interface MemoryStore {
  memories: Memory[]
  loading: boolean
  panelOpen: boolean
  fetchMemories: () => Promise<void>
  createMemory: (content: string, pinned?: boolean) => Promise<Memory>
  deleteMemory: (id: string) => Promise<void>
  togglePin: (id: string, pinned: boolean) => Promise<void>
  togglePanel: () => void
  setPanelOpen: (open: boolean) => void
}

const API = '/api'

export const useMemoryStore = create<MemoryStore>((set, get) => ({
  memories: [],
  loading: false,
  panelOpen: false,

  fetchMemories: async () => {
    set({ loading: true })
    try {
      const res = await fetch(`${API}/memories`)
      if (!res.ok) throw new Error('Failed to fetch memories')
      const memories: Memory[] = await res.json()
      set({ memories, loading: false })
    } catch {
      set({ loading: false })
    }
  },

  createMemory: async (content: string, pinned = true) => {
    const res = await fetch(`${API}/memories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, pinned: pinned ? 1 : 0, type: 'pinned_note' }),
    })
    if (!res.ok) throw new Error('Failed to create memory')
    const memory: Memory = await res.json()
    set(state => ({ memories: [memory, ...state.memories] }))
    return memory
  },

  deleteMemory: async (id: string) => {
    const res = await fetch(`${API}/memories/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete memory')
    set(state => ({ memories: state.memories.filter(m => m.id !== id) }))
  },

  togglePin: async (id: string, pinned: boolean) => {
    const res = await fetch(`${API}/memories/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pinned: pinned ? 1 : 0 }),
    })
    if (!res.ok) throw new Error('Failed to update memory')
    const updated: Memory = await res.json()
    set(state => ({
      memories: state.memories.map(m => m.id === id ? updated : m),
    }))
  },

  togglePanel: () => {
    const { panelOpen } = get()
    set({ panelOpen: !panelOpen })
  },

  setPanelOpen: (open: boolean) => set({ panelOpen: open }),
}))
