import { Router, Request, Response } from 'express'
import db from '../db'

const router = Router()

// GET /api/memories
router.get('/', (req: Request, res: Response) => {
  const { type, pinned } = req.query

  let query = 'SELECT * FROM memories WHERE 1=1'
  const params: unknown[] = []

  if (type) {
    query += ' AND type = ?'
    params.push(type)
  }
  if (pinned !== undefined) {
    query += ' AND pinned = ?'
    params.push(pinned === 'true' || pinned === '1' ? 1 : 0)
  }

  query += ' ORDER BY created_at DESC'

  const memories = db.prepare(query).all(...params)
  res.json(memories)
})

// POST /api/memories
router.post('/', (req: Request, res: Response) => {
  const { type = 'pinned_note', content, date, pinned = 0 } = req.body

  if (!content?.trim()) {
    return res.status(400).json({ error: 'Content is required' })
  }

  const id = crypto.randomUUID()
  const now = new Date().toISOString()

  db.prepare(`
    INSERT INTO memories (id, type, content, date, pinned, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, type, content.trim(), date ?? null, pinned ? 1 : 0, now)

  const memory = db.prepare('SELECT * FROM memories WHERE id = ?').get(id)
  return res.status(201).json(memory)
})

// PATCH /api/memories/:id
router.patch('/:id', (req: Request, res: Response) => {
  const { id } = req.params
  const memory = db.prepare('SELECT * FROM memories WHERE id = ?').get(id)

  if (!memory) {
    return res.status(404).json({ error: 'Memory not found' })
  }

  const allowedFields = ['content', 'pinned']
  const updates: string[] = []
  const values: unknown[] = []

  for (const field of allowedFields) {
    if (field in req.body) {
      updates.push(`${field} = ?`)
      values.push(field === 'pinned' ? (req.body[field] ? 1 : 0) : req.body[field])
    }
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No valid fields to update' })
  }

  values.push(id)
  db.prepare(`UPDATE memories SET ${updates.join(', ')} WHERE id = ?`).run(...values)

  const updated = db.prepare('SELECT * FROM memories WHERE id = ?').get(id)
  return res.json(updated)
})

// DELETE /api/memories/:id
router.delete('/:id', (req: Request, res: Response) => {
  const { id } = req.params
  const memory = db.prepare('SELECT * FROM memories WHERE id = ?').get(id)

  if (!memory) {
    return res.status(404).json({ error: 'Memory not found' })
  }

  db.prepare('DELETE FROM memories WHERE id = ?').run(id)
  return res.status(204).send()
})

export default router
