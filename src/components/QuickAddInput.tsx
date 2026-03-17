import { useState, useRef, useEffect } from 'react'
import { useTaskStore } from '../store/taskStore'
import { CreateTaskInput } from '../types'

interface QuickAddInputProps {
  defaultValues?: Partial<CreateTaskInput>
  placeholder?: string
  onAdded?: () => void
  autoFocus?: boolean
}

export default function QuickAddInput({
  defaultValues = {},
  placeholder = 'Add task...',
  onAdded,
  autoFocus = false,
}: QuickAddInputProps) {
  const { createTask } = useTaskStore()
  const [value, setValue] = useState('')
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus()
    }
  }, [autoFocus])

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const trimmed = value.trim()
    if (!trimmed) return

    setLoading(true)
    try {
      await createTask({ title: trimmed, ...defaultValues })
      setValue('')
      onAdded?.()
    } catch (err) {
      console.error('Failed to create task:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <span className="text-gray-500 text-sm">+</span>
      <input
        ref={inputRef}
        className="flex-1 bg-transparent text-sm text-gray-300 placeholder-gray-600 outline-none border-b border-transparent focus:border-gray-600 transition-colors py-1"
        placeholder={placeholder}
        value={value}
        disabled={loading}
        onChange={e => setValue(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Escape') {
            setValue('')
            inputRef.current?.blur()
          }
        }}
      />
      {value && (
        <button
          type="submit"
          disabled={loading}
          className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
        >
          {loading ? '...' : 'Add'}
        </button>
      )}
    </form>
  )
}
