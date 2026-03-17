'use strict'

const { Router } = require('express')
const db = require('../db.cjs')

const router = Router()

// GET /api/labels
router.get('/', (_req, res) => {
  const labels = db.prepare('SELECT * FROM labels ORDER BY name ASC').all()
  res.json(labels)
})

// POST /api/labels
router.post('/', (req, res) => {
  const { name, color = '#6366f1' } = req.body

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Name is required' })
  }

  const now = new Date().toISOString()
  const trimmedName = name.trim()

  const existing = db.prepare('SELECT name FROM labels WHERE name = ?').get(trimmedName)
  if (existing) {
    return res.status(409).json({ error: 'Label already exists' })
  }

  db.prepare('INSERT INTO labels (name, color, created_at) VALUES (?, ?, ?)').run(trimmedName, color, now)

  const label = db.prepare('SELECT * FROM labels WHERE name = ?').get(trimmedName)
  return res.status(201).json(label)
})

module.exports = router
