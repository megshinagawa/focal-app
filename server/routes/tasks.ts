import { Router, Request, Response } from 'express'
import db from '../db'

const router = Router()

// GET /api/tasks
router.get('/', (req: Request, res: Response) => {
  const { status, planned_date, label } = req.query

  let query = 'SELECT * FROM tasks WHERE 1=1'
  const params: unknown[] = []

  if (status) {
    query += ' AND status = ?'
    params.push(status)
  }
  if (planned_date === 'null') {
    query += ' AND planned_date IS NULL'
  } else if (planned_date) {
    query += ' AND planned_date = ?'
    params.push(planned_date)
  }
  if (label) {
    query += ' AND label = ?'
    params.push(label)
  }

  query += ' ORDER BY created_at ASC'

  const tasks = db.prepare(query).all(...params)
  res.json(tasks)
})

// POST /api/tasks
router.post('/', (req: Request, res: Response) => {
  const {
    title,
    status = 'backlog',
    deadline,
    time_estimate,
    time_actual,
    notes,
    label,
    planned_date,
  } = req.body

  if (!title?.trim()) {
    return res.status(400).json({ error: 'Title is required' })
  }

  const id = crypto.randomUUID()
  const now = new Date().toISOString()

  db.prepare(`
    INSERT INTO tasks (id, title, status, deadline, time_estimate, time_actual, notes, label, planned_date, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, title.trim(), status, deadline ?? null, time_estimate ?? null, time_actual ?? null, notes ?? null, label ?? null, planned_date ?? null, now, now)

  // Auto-create label if new
  if (label) {
    const existingLabel = db.prepare('SELECT name FROM labels WHERE name = ?').get(label)
    if (!existingLabel) {
      db.prepare('INSERT INTO labels (name, color, created_at) VALUES (?, ?, ?)').run(label, '#6366f1', now)
    }
  }

  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id)
  return res.status(201).json(task)
})

// PATCH /api/tasks/:id
router.patch('/:id', (req: Request, res: Response) => {
  const { id } = req.params
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id)

  if (!task) {
    return res.status(404).json({ error: 'Task not found' })
  }

  const allowedFields = ['title', 'status', 'deadline', 'time_estimate', 'time_actual', 'notes', 'label', 'planned_date']
  const updates: string[] = []
  const values: unknown[] = []

  for (const field of allowedFields) {
    if (field in req.body) {
      updates.push(`${field} = ?`)
      values.push(req.body[field] ?? null)
    }
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No valid fields to update' })
  }

  updates.push('updated_at = ?')
  values.push(new Date().toISOString())
  values.push(id)

  db.prepare(`UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`).run(...values)

  // Auto-create label if new
  if (req.body.label) {
    const now = new Date().toISOString()
    const existingLabel = db.prepare('SELECT name FROM labels WHERE name = ?').get(req.body.label)
    if (!existingLabel) {
      db.prepare('INSERT INTO labels (name, color, created_at) VALUES (?, ?, ?)').run(req.body.label, '#6366f1', now)
    }
  }

  const updated = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id)
  return res.json(updated)
})

// DELETE /api/tasks/:id
router.delete('/:id', (req: Request, res: Response) => {
  const { id } = req.params
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id)

  if (!task) {
    return res.status(404).json({ error: 'Task not found' })
  }

  db.prepare('DELETE FROM tasks WHERE id = ?').run(id)
  return res.status(204).send()
})

export default router
