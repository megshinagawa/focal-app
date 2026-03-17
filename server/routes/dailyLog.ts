import { Router, Request, Response } from 'express'
import db from '../db'

const router = Router()

// GET /api/daily-log/:date
router.get('/:date', (req: Request, res: Response) => {
  const { date } = req.params
  let log = db.prepare('SELECT * FROM daily_logs WHERE date = ?').get(date)

  if (!log) {
    // Return empty log structure
    return res.json({
      id: null,
      date,
      intention: null,
      checked_in_at: null,
      checked_out_at: null,
      reflection_well: null,
      reflection_blocked: null,
      reflection_carry: null,
      mood_rating: null,
    })
  }

  return res.json(log)
})

// POST /api/daily-log/:date/checkin
router.post('/:date/checkin', (req: Request, res: Response) => {
  const { date } = req.params
  const { intention, rollover_task_ids = [] } = req.body

  const now = new Date().toISOString()
  const id = crypto.randomUUID()

  // Upsert the daily log
  const existing = db.prepare('SELECT id FROM daily_logs WHERE date = ?').get(date) as { id: string } | undefined

  if (existing) {
    db.prepare(`
      UPDATE daily_logs SET intention = ?, checked_in_at = ? WHERE date = ?
    `).run(intention ?? null, now, date)
  } else {
    db.prepare(`
      INSERT INTO daily_logs (id, date, intention, checked_in_at)
      VALUES (?, ?, ?, ?)
    `).run(id, date, intention ?? null, now)
  }

  // Handle task rollover
  if (Array.isArray(rollover_task_ids) && rollover_task_ids.length > 0) {
    const stmt = db.prepare(`UPDATE tasks SET planned_date = ?, status = 'planned', updated_at = ? WHERE id = ?`)
    for (const taskId of rollover_task_ids) {
      stmt.run(date, now, taskId)
    }
  }

  const log = db.prepare('SELECT * FROM daily_logs WHERE date = ?').get(date)
  return res.json(log)
})

// POST /api/daily-log/:date/checkout
router.post('/:date/checkout', (req: Request, res: Response) => {
  const { date } = req.params
  const { reflection_well, reflection_blocked, reflection_carry, mood_rating } = req.body

  const now = new Date().toISOString()
  const id = crypto.randomUUID()

  const existing = db.prepare('SELECT id FROM daily_logs WHERE date = ?').get(date) as { id: string } | undefined

  if (existing) {
    db.prepare(`
      UPDATE daily_logs
      SET checked_out_at = ?, reflection_well = ?, reflection_blocked = ?, reflection_carry = ?, mood_rating = ?
      WHERE date = ?
    `).run(now, reflection_well ?? null, reflection_blocked ?? null, reflection_carry ?? null, mood_rating ?? null, date)
  } else {
    db.prepare(`
      INSERT INTO daily_logs (id, date, checked_out_at, reflection_well, reflection_blocked, reflection_carry, mood_rating)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, date, now, reflection_well ?? null, reflection_blocked ?? null, reflection_carry ?? null, mood_rating ?? null)
  }

  // Auto-save reflection to memories
  if (reflection_well || reflection_blocked || reflection_carry) {
    const content = [
      reflection_well ? `What went well: ${reflection_well}` : '',
      reflection_blocked ? `What got in the way: ${reflection_blocked}` : '',
      reflection_carry ? `What carries over: ${reflection_carry}` : '',
    ].filter(Boolean).join('\n')

    db.prepare(`
      INSERT INTO memories (id, type, content, date, pinned, created_at)
      VALUES (?, 'reflection_export', ?, ?, 0, ?)
    `).run(crypto.randomUUID(), content, date, now)
  }

  const log = db.prepare('SELECT * FROM daily_logs WHERE date = ?').get(date)
  return res.json(log)
})

export default router
