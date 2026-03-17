import { useState } from 'react'
import { useMemoryStore } from '../store/memoryStore'
import { Memory } from '../types'

interface MemoryPanelProps {
  yesterdayDate: string
}

export default function MemoryPanel({ yesterdayDate }: MemoryPanelProps) {
  const { memories, panelOpen, createMemory, deleteMemory, togglePin, setPanelOpen } = useMemoryStore()
  const [newNote, setNewNote] = useState('')
  const [adding, setAdding] = useState(false)

  const pinnedMemories = memories.filter(m => m.pinned === 1 && m.type === 'pinned_note')
  const unpinnedNotes = memories.filter(m => m.pinned !== 1 && m.type === 'pinned_note')
  const reflections = memories.filter(m => m.type === 'reflection_export' && m.date === yesterdayDate)

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newNote.trim()
    if (!trimmed) return
    try {
      await createMemory(trimmed, true)
      setNewNote('')
      setAdding(false)
    } catch (err) {
      console.error('Failed to add note:', err)
    }
  }

  if (!panelOpen) return null

  return (
    <div className="fixed right-0 top-0 h-full w-72 bg-gray-900 border-l border-gray-700 shadow-2xl z-40 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-gray-200">Memory</span>
          <kbd className="text-[10px] text-gray-600 bg-gray-800 border border-gray-700 rounded px-1">M</kbd>
        </div>
        <button
          onClick={() => setPanelOpen(false)}
          className="text-gray-500 hover:text-gray-300 transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 4L4 12M4 4l8 8" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Pinned notes section */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1">
              <span>📌</span> Pinned
            </h3>
            <button
              onClick={() => setAdding(!adding)}
              className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              + Add
            </button>
          </div>

          {adding && (
            <form onSubmit={handleAddNote} className="mb-2">
              <textarea
                autoFocus
                className="w-full bg-gray-800 text-white text-xs rounded-lg p-2 outline-none border border-gray-600 focus:border-indigo-500 resize-none"
                rows={3}
                placeholder="Write a pinned note..."
                value={newNote}
                onChange={e => setNewNote(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleAddNote(e as unknown as React.FormEvent)
                  }
                  if (e.key === 'Escape') {
                    setAdding(false)
                    setNewNote('')
                  }
                }}
              />
              <div className="flex justify-end gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => { setAdding(false); setNewNote('') }}
                  className="text-xs text-gray-500 hover:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-2 py-0.5 rounded transition-colors"
                >
                  Pin
                </button>
              </div>
            </form>
          )}

          {pinnedMemories.length === 0 && !adding ? (
            <p className="text-xs text-gray-600 italic">No pinned notes yet</p>
          ) : (
            <div className="space-y-2">
              {pinnedMemories.map(memory => (
                <MemoryItem
                  key={memory.id}
                  memory={memory}
                  onDelete={() => deleteMemory(memory.id)}
                  onTogglePin={() => togglePin(memory.id, memory.pinned !== 1)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Unpinned notes */}
        {unpinnedNotes.length > 0 && (
          <section>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Notes
            </h3>
            <div className="space-y-2">
              {unpinnedNotes.map(memory => (
                <MemoryItem
                  key={memory.id}
                  memory={memory}
                  onDelete={() => deleteMemory(memory.id)}
                  onTogglePin={() => togglePin(memory.id, memory.pinned !== 1)}
                />
              ))}
            </div>
          </section>
        )}

        {/* Yesterday's reflection */}
        <section>
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Yesterday ({yesterdayDate})
          </h3>
          {reflections.length === 0 ? (
            <p className="text-xs text-gray-600 italic">No reflection recorded</p>
          ) : (
            <div className="space-y-2">
              {reflections.map(memory => (
                <div key={memory.id} className="bg-gray-800/50 rounded-lg p-3 border border-gray-700/50">
                  <p className="text-xs text-gray-400 whitespace-pre-wrap leading-relaxed">{memory.content}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* All reflections */}
        {memories.filter(m => m.type === 'reflection_export' && m.date !== yesterdayDate).length > 0 && (
          <section>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Past Reflections
            </h3>
            <div className="space-y-2">
              {memories
                .filter(m => m.type === 'reflection_export' && m.date !== yesterdayDate)
                .slice(0, 5)
                .map(memory => (
                  <div key={memory.id} className="bg-gray-800/30 rounded-lg p-2 border border-gray-700/30">
                    <p className="text-[10px] text-gray-500 mb-1">{memory.date}</p>
                    <p className="text-xs text-gray-500 whitespace-pre-wrap leading-relaxed line-clamp-3">{memory.content}</p>
                  </div>
                ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

interface MemoryItemProps {
  memory: Memory
  onDelete: () => void
  onTogglePin: () => void
}

function MemoryItem({ memory, onDelete, onTogglePin }: MemoryItemProps) {
  const [showConfirm, setShowConfirm] = useState(false)

  return (
    <div className="group bg-gray-800/50 rounded-lg p-3 border border-gray-700/50 hover:border-gray-600 transition-colors">
      <p className="text-xs text-gray-300 whitespace-pre-wrap leading-relaxed">{memory.content}</p>
      <div className="flex items-center gap-2 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={onTogglePin}
          className="text-[10px] text-gray-500 hover:text-yellow-400 transition-colors"
          title={memory.pinned === 1 ? 'Unpin' : 'Pin'}
        >
          {memory.pinned === 1 ? 'Unpin' : 'Pin'}
        </button>
        {showConfirm ? (
          <div className="flex items-center gap-1 ml-auto">
            <button onClick={onDelete} className="text-[10px] text-red-400 hover:text-red-300">Delete</button>
            <button onClick={() => setShowConfirm(false)} className="text-[10px] text-gray-500 hover:text-gray-300">Cancel</button>
          </div>
        ) : (
          <button
            onClick={() => setShowConfirm(true)}
            className="text-[10px] text-gray-600 hover:text-red-400 transition-colors ml-auto"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  )
}
