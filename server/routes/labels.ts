import { Router, Request, Response } from 'express'
import db from '../db'

const router = Router()

// GET /api/labels
router.get('/', (_req: Request, res: Response) => {
  const labels = db.prepare('SELECT * FROM labels ORDER BY name ASC').all()
  res.json(labels)
})

// POST /api/labels
router.post('/', (req: Request, res: Response) => {
  const { name, color = '#6366f1' } = req.body

  if (!name?.trim()) {
    return res.status(400).json({ error: 'Name is required' })
  }

  const now = new Date().toISOString()

  const existing = db.prepare('SELECT name FROM labels WHERE name = ?').get(name.trim())
  if (existing) {
    return res.status(409).json({ error: 'Label already exists' })
  }

  db.prepare('INSERT INTO labels (name, color, created_at) VALUES (?, ?, ?)').run(name.trim(), color, now)

  const label = db.prepare('SELECT * FROM labels WHERE name = ?').get(name.trim())
  return res.status(201).json(label)
})

export default router
