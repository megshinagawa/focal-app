'use strict'

/**
 * Focal Phase 1 — In-depth API Functionality Tests
 *
 * Requires the server to be running: npm run server
 * Run tests:        node tests/api.test.cjs
 * Run + clean DB:   node tests/api.test.cjs --clean
 *
 * Covers:
 *   - Health check
 *   - Tasks CRUD + filtering
 *   - Task status lifecycle
 *   - Labels auto-creation
 *   - Daily log: check-in, rollover, check-out, reflection → memory auto-save
 *   - Memories CRUD + filtering + pin/unpin
 *   - Labels API
 *   - Input validation & error cases (400, 404)
 *   - Data persistence (create then fetch)
 */

const BASE = 'http://localhost:3001/api'
const CLEAN = process.argv.includes('--clean')

// ─── Utility ─────────────────────────────────────────────────────────────────

let passed = 0
let failed = 0
const failures = []

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

async function run(name, fn) {
  try {
    await fn()
    console.log(`  ✓ ${name}`)
    passed++
  } catch (err) {
    console.log(`  ✗ ${name}`)
    console.log(`      → ${err.message}`)
    failed++
    failures.push({ name, error: err.message })
  }
}

async function api(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  }
  if (body !== undefined) opts.body = JSON.stringify(body)
  const res = await fetch(`${BASE}${path}`, opts)
  const text = await res.text()
  let json
  try { json = JSON.parse(text) } catch { json = text }
  return { status: res.status, body: json }
}

// ─── Test Suites ──────────────────────────────────────────────────────────────

// Unique suffix to avoid collisions with existing DB data
const RUN_ID = Date.now().toString(36)
const TODAY = new Date().toISOString().split('T')[0]
const YESTERDAY = new Date(Date.now() - 86400000).toISOString().split('T')[0]
const TOMORROW = new Date(Date.now() + 86400000).toISOString().split('T')[0]

// Shared state across tests
const state = {}

// ── 1. Health Check ──────────────────────────────────────────────────────────

async function testHealth() {
  console.log('\n[1] Health Check')

  await run('GET /api/health returns 200', async () => {
    const { status, body } = await api('GET', '/health')
    assert(status === 200, `Expected 200, got ${status}`)
    assert(body.status === 'ok', `Expected status "ok", got "${body.status}"`)
  })
}

// ── 2. Tasks — CRUD ──────────────────────────────────────────────────────────

async function testTasksCRUD() {
  console.log('\n[2] Tasks — CRUD')

  await run('POST /api/tasks — creates task with title only (defaults to backlog)', async () => {
    const { status, body } = await api('POST', '/tasks', { title: `Test task ${RUN_ID}` })
    assert(status === 201, `Expected 201, got ${status}`)
    assert(body.id, 'Missing id')
    assert(body.title === `Test task ${RUN_ID}`, `Title mismatch: ${body.title}`)
    assert(body.status === 'backlog', `Expected status "backlog", got "${body.status}"`)
    assert(body.created_at, 'Missing created_at')
    assert(body.updated_at, 'Missing updated_at')
    assert(body.deadline === null, 'deadline should be null')
    assert(body.time_estimate === null, 'time_estimate should be null')
    assert(body.time_actual === null, 'time_actual should be null')
    assert(body.notes === null, 'notes should be null')
    assert(body.label === null, 'label should be null')
    assert(body.planned_date === null, 'planned_date should be null')
    state.task1 = body
  })

  await run('POST /api/tasks — creates task with all fields', async () => {
    const payload = {
      title: `Full task ${RUN_ID}`,
      status: 'planned',
      deadline: TOMORROW,
      time_estimate: 60,
      time_actual: 0,
      notes: 'Some notes here',
      label: `testlabel_${RUN_ID}`,
      planned_date: TODAY,
    }
    const { status, body } = await api('POST', '/tasks', payload)
    assert(status === 201, `Expected 201, got ${status}`)
    assert(body.title === payload.title, 'Title mismatch')
    assert(body.status === 'planned', `Expected "planned", got "${body.status}"`)
    assert(body.deadline === TOMORROW, 'Deadline mismatch')
    assert(body.time_estimate === 60, `time_estimate should be 60, got ${body.time_estimate}`)
    assert(body.time_actual === 0, `time_actual should be 0, got ${body.time_actual}`)
    assert(body.notes === 'Some notes here', 'Notes mismatch')
    assert(body.label === `testlabel_${RUN_ID}`, 'Label mismatch')
    assert(body.planned_date === TODAY, 'planned_date mismatch')
    state.task2 = body
  })

  await run('POST /api/tasks — 400 when title is missing', async () => {
    const { status, body } = await api('POST', '/tasks', { status: 'backlog' })
    assert(status === 400, `Expected 400, got ${status}`)
    assert(body.error, 'Expected error message')
  })

  await run('POST /api/tasks — 400 when title is empty string', async () => {
    const { status, body } = await api('POST', '/tasks', { title: '   ' })
    assert(status === 400, `Expected 400, got ${status}`)
    assert(body.error, 'Expected error message')
  })

  await run('POST /api/tasks — trims whitespace from title', async () => {
    const { status, body } = await api('POST', '/tasks', { title: `  trimmed_${RUN_ID}  ` })
    assert(status === 201, `Expected 201, got ${status}`)
    assert(body.title === `trimmed_${RUN_ID}`, `Expected trimmed title, got "${body.title}"`)
    state.taskTrimmed = body
  })

  await run('GET /api/tasks — returns array including created tasks', async () => {
    const { status, body } = await api('GET', '/tasks')
    assert(status === 200, `Expected 200, got ${status}`)
    assert(Array.isArray(body), 'Expected array')
    const ids = body.map(t => t.id)
    assert(ids.includes(state.task1.id), 'task1 not in list')
    assert(ids.includes(state.task2.id), 'task2 not in list')
  })

  await run('GET /api/tasks — ordered by created_at ASC', async () => {
    const { body } = await api('GET', '/tasks')
    const times = body.map(t => new Date(t.created_at).getTime())
    for (let i = 1; i < times.length; i++) {
      assert(times[i] >= times[i - 1], `Tasks not sorted ASC at index ${i}`)
    }
  })

  await run('PATCH /api/tasks/:id — updates single field', async () => {
    const { status, body } = await api('PATCH', `/tasks/${state.task1.id}`, { notes: 'Updated notes' })
    assert(status === 200, `Expected 200, got ${status}`)
    assert(body.notes === 'Updated notes', `Notes mismatch: ${body.notes}`)
    assert(body.title === state.task1.title, 'Title should be unchanged')
  })

  await run('PATCH /api/tasks/:id — updates multiple fields', async () => {
    const { status, body } = await api('PATCH', `/tasks/${state.task1.id}`, {
      time_estimate: 30,
      deadline: TOMORROW,
      label: `updlabel_${RUN_ID}`,
    })
    assert(status === 200, `Expected 200, got ${status}`)
    assert(body.time_estimate === 30, `time_estimate mismatch: ${body.time_estimate}`)
    assert(body.deadline === TOMORROW, `deadline mismatch: ${body.deadline}`)
    assert(body.label === `updlabel_${RUN_ID}`, `label mismatch: ${body.label}`)
  })

  await run('PATCH /api/tasks/:id — updated_at advances after update', async () => {
    const before = state.task1.updated_at
    await new Promise(r => setTimeout(r, 10))
    const { body } = await api('PATCH', `/tasks/${state.task1.id}`, { notes: 'Changed again' })
    assert(body.updated_at > before, `updated_at should advance (before: ${before}, after: ${body.updated_at})`)
  })

  await run('PATCH /api/tasks/:id — 404 for unknown id', async () => {
    const { status, body } = await api('PATCH', '/tasks/nonexistent-id', { title: 'x' })
    assert(status === 404, `Expected 404, got ${status}`)
    assert(body.error, 'Expected error message')
  })

  await run('PATCH /api/tasks/:id — 400 when no valid fields provided', async () => {
    const { status, body } = await api('PATCH', `/tasks/${state.task1.id}`, { unknown_field: 'x' })
    assert(status === 400, `Expected 400, got ${status}`)
    assert(body.error, 'Expected error message')
  })

  await run('PATCH /api/tasks/:id — can null out optional fields', async () => {
    const { status, body } = await api('PATCH', `/tasks/${state.task1.id}`, { deadline: null, notes: null })
    assert(status === 200, `Expected 200, got ${status}`)
    assert(body.deadline === null, `deadline should be null, got ${body.deadline}`)
    assert(body.notes === null, `notes should be null, got ${body.notes}`)
  })

  await run('DELETE /api/tasks/:id — deletes task (204)', async () => {
    const { status } = await api('DELETE', `/tasks/${state.taskTrimmed.id}`)
    assert(status === 204, `Expected 204, got ${status}`)
  })

  await run('DELETE /api/tasks/:id — deleted task no longer in GET /tasks', async () => {
    const { body } = await api('GET', '/tasks')
    const ids = body.map(t => t.id)
    assert(!ids.includes(state.taskTrimmed.id), 'Deleted task still appears in list')
  })

  await run('DELETE /api/tasks/:id — 404 for unknown id', async () => {
    const { status, body } = await api('DELETE', '/tasks/nonexistent-id')
    assert(status === 404, `Expected 404, got ${status}`)
    assert(body.error, 'Expected error message')
  })
}

// ── 3. Tasks — Filtering ─────────────────────────────────────────────────────

async function testTasksFiltering() {
  console.log('\n[3] Tasks — Filtering')

  // Create known tasks for filter tests
  await run('setup: create backlog task for filter tests', async () => {
    const { body } = await api('POST', '/tasks', {
      title: `filter_backlog_${RUN_ID}`,
      status: 'backlog',
      label: `filterlabel_${RUN_ID}`,
    })
    assert(body.id, 'Missing id')
    state.filterBacklog = body
  })

  await run('setup: create planned task for today', async () => {
    const { body } = await api('POST', '/tasks', {
      title: `filter_today_${RUN_ID}`,
      status: 'planned',
      planned_date: TODAY,
      label: `filterlabel_${RUN_ID}`,
    })
    assert(body.id, 'Missing id')
    state.filterToday = body
  })

  await run('setup: create done task', async () => {
    const { body } = await api('POST', '/tasks', {
      title: `filter_done_${RUN_ID}`,
      status: 'done',
    })
    assert(body.id, 'Missing id')
    state.filterDone = body
  })

  await run('GET /api/tasks?status=backlog — only returns backlog tasks', async () => {
    const { status, body } = await api('GET', '/tasks?status=backlog')
    assert(status === 200, `Expected 200, got ${status}`)
    assert(Array.isArray(body), 'Expected array')
    for (const t of body) {
      assert(t.status === 'backlog', `Non-backlog task in results: ${t.status}`)
    }
    assert(body.some(t => t.id === state.filterBacklog.id), 'filterBacklog task missing')
  })

  await run('GET /api/tasks?status=done — only returns done tasks', async () => {
    const { body } = await api('GET', '/tasks?status=done')
    for (const t of body) {
      assert(t.status === 'done', `Non-done task in results: ${t.status}`)
    }
    assert(body.some(t => t.id === state.filterDone.id), 'filterDone task missing')
  })

  await run(`GET /api/tasks?planned_date=${TODAY} — returns only today's tasks`, async () => {
    const { status, body } = await api('GET', `/tasks?planned_date=${TODAY}`)
    assert(status === 200, `Expected 200, got ${status}`)
    for (const t of body) {
      assert(t.planned_date === TODAY, `Wrong planned_date: ${t.planned_date}`)
    }
    assert(body.some(t => t.id === state.filterToday.id), 'filterToday task missing')
  })

  await run('GET /api/tasks?planned_date=null — returns tasks with no planned date', async () => {
    const { status, body } = await api('GET', '/tasks?planned_date=null')
    assert(status === 200, `Expected 200, got ${status}`)
    for (const t of body) {
      assert(t.planned_date === null, `Task has planned_date: ${t.planned_date}`)
    }
  })

  await run('GET /api/tasks?label=... — filters by label', async () => {
    const { status, body } = await api('GET', `/tasks?label=filterlabel_${RUN_ID}`)
    assert(status === 200, `Expected 200, got ${status}`)
    assert(body.length >= 2, `Expected at least 2 tasks with this label, got ${body.length}`)
    for (const t of body) {
      assert(t.label === `filterlabel_${RUN_ID}`, `Wrong label: ${t.label}`)
    }
  })

  await run('GET /api/tasks?status=planned&planned_date=TODAY — combined filters work', async () => {
    const { status, body } = await api('GET', `/tasks?status=planned&planned_date=${TODAY}`)
    assert(status === 200, `Expected 200, got ${status}`)
    for (const t of body) {
      assert(t.status === 'planned', `Non-planned task: ${t.status}`)
      assert(t.planned_date === TODAY, `Wrong date: ${t.planned_date}`)
    }
    assert(body.some(t => t.id === state.filterToday.id), 'filterToday task missing')
  })
}

// ── 4. Tasks — Status Lifecycle ──────────────────────────────────────────────

async function testStatusLifecycle() {
  console.log('\n[4] Tasks — Status Lifecycle')

  await run('setup: create lifecycle task', async () => {
    const { body } = await api('POST', '/tasks', { title: `lifecycle_${RUN_ID}` })
    state.lifecycle = body
    assert(body.status === 'backlog', 'Should start as backlog')
  })

  const transitions = [
    ['backlog', 'planned'],
    ['planned', 'in_progress'],
    ['in_progress', 'done'],
  ]

  for (const [from, to] of transitions) {
    await run(`PATCH status: ${from} → ${to}`, async () => {
      const { status, body } = await api('PATCH', `/tasks/${state.lifecycle.id}`, { status: to })
      assert(status === 200, `Expected 200, got ${status}`)
      assert(body.status === to, `Expected status "${to}", got "${body.status}"`)
      state.lifecycle = body
    })
  }

  await run('PATCH status: done → cancelled', async () => {
    const { body } = await api('PATCH', `/tasks/${state.lifecycle.id}`, { status: 'cancelled' })
    assert(body.status === 'cancelled', `Expected "cancelled", got "${body.status}"`)
  })

  await run('PATCH status: cancelled → backlog (re-open)', async () => {
    const { body } = await api('PATCH', `/tasks/${state.lifecycle.id}`, { status: 'backlog' })
    assert(body.status === 'backlog', `Expected "backlog", got "${body.status}"`)
  })
}

// ── 5. Labels ────────────────────────────────────────────────────────────────

async function testLabels() {
  console.log('\n[5] Labels')

  await run('GET /api/labels — returns array', async () => {
    const { status, body } = await api('GET', '/labels')
    assert(status === 200, `Expected 200, got ${status}`)
    assert(Array.isArray(body), 'Expected array')
  })

  await run('POST /api/labels — creates label with default color', async () => {
    const { status, body } = await api('POST', '/labels', { name: `label_manual_${RUN_ID}` })
    assert(status === 201, `Expected 201, got ${status}`)
    assert(body.name === `label_manual_${RUN_ID}`, `Name mismatch: ${body.name}`)
    assert(body.color === '#6366f1', `Expected default color #6366f1, got ${body.color}`)
    assert(body.created_at, 'Missing created_at')
    state.labelManual = body
  })

  await run('POST /api/labels — creates label with custom color', async () => {
    const { status, body } = await api('POST', '/labels', {
      name: `label_colored_${RUN_ID}`,
      color: '#ff0000',
    })
    assert(status === 201, `Expected 201, got ${status}`)
    assert(body.color === '#ff0000', `Expected #ff0000, got ${body.color}`)
  })

  await run('Auto-create label via POST /api/tasks — label appears in GET /api/labels', async () => {
    const labelName = `autolabel_${RUN_ID}`
    await api('POST', '/tasks', { title: `auto label task ${RUN_ID}`, label: labelName })
    const { body } = await api('GET', '/labels')
    assert(body.some(l => l.name === labelName), `Auto-created label "${labelName}" not in labels list`)
  })

  await run('Auto-create label does not duplicate existing label', async () => {
    const labelName = `label_manual_${RUN_ID}`
    // Create another task with the same label
    await api('POST', '/tasks', { title: `dup label task ${RUN_ID}`, label: labelName })
    const { body } = await api('GET', '/labels')
    const matching = body.filter(l => l.name === labelName)
    assert(matching.length === 1, `Expected 1 label entry, found ${matching.length}`)
  })

  await run('GET /api/labels — labels list includes auto-created labels from tasks', async () => {
    const { body } = await api('GET', '/labels')
    const names = body.map(l => l.name)
    assert(names.includes(`testlabel_${RUN_ID}`), 'testlabel not found (from earlier task2 creation)')
  })
}

// ── 6. Daily Log — Check-In ──────────────────────────────────────────────────

async function testCheckIn() {
  console.log('\n[6] Daily Log — Check-In')

  const testDate = `${TODAY.slice(0, 7)}-${String(parseInt(TODAY.slice(8)) + 1).padStart(2, '0')}`
  // Use a slightly-future test date to avoid collisions with real check-ins
  const safeDate = `2099-01-${RUN_ID.slice(-2).padStart(2, '0') || '15'}`

  state.checkInDate = safeDate

  await run('GET /api/daily-log/:date — returns empty stub for unknown date', async () => {
    const { status, body } = await api('GET', `/daily-log/${safeDate}`)
    assert(status === 200, `Expected 200, got ${status}`)
    assert(body.date === safeDate, `date mismatch: ${body.date}`)
    assert(body.id === null, `id should be null for new date, got ${body.id}`)
    assert(body.intention === null, 'intention should be null')
    assert(body.checked_in_at === null, 'checked_in_at should be null')
    assert(body.checked_out_at === null, 'checked_out_at should be null')
  })

  await run('POST /api/daily-log/:date/checkin — creates log entry', async () => {
    const { status, body } = await api('POST', `/daily-log/${safeDate}/checkin`, {
      intention: 'Ship the feature today',
    })
    assert(status === 200, `Expected 200, got ${status}`)
    assert(body.date === safeDate, `date mismatch: ${body.date}`)
    assert(body.intention === 'Ship the feature today', `intention mismatch: ${body.intention}`)
    assert(body.checked_in_at !== null, 'checked_in_at should be set')
    assert(body.id !== null, 'id should be assigned')
    state.checkInLog = body
  })

  await run('GET /api/daily-log/:date — returns created log entry', async () => {
    const { body } = await api('GET', `/daily-log/${safeDate}`)
    assert(body.id === state.checkInLog.id, 'id mismatch')
    assert(body.intention === 'Ship the feature today', 'intention mismatch')
    assert(body.checked_in_at !== null, 'checked_in_at should be set')
  })

  await run('POST /api/daily-log/:date/checkin — idempotent: re-check-in updates existing log', async () => {
    const { status, body } = await api('POST', `/daily-log/${safeDate}/checkin`, {
      intention: 'Updated intention',
    })
    assert(status === 200, `Expected 200, got ${status}`)
    assert(body.intention === 'Updated intention', `intention mismatch: ${body.intention}`)
    assert(body.id === state.checkInLog.id, 'id should remain same on re-check-in')
  })

  await run('POST /api/daily-log/:date/checkin — works without intention (null)', async () => {
    const altDate = `2099-02-${RUN_ID.slice(-2).padStart(2, '0') || '15'}`
    const { status, body } = await api('POST', `/daily-log/${altDate}/checkin`, {})
    assert(status === 200, `Expected 200, got ${status}`)
    assert(body.intention === null, `intention should be null, got: ${body.intention}`)
    assert(body.checked_in_at !== null, 'checked_in_at should be set')
    state.altDate = altDate
  })
}

// ── 7. Daily Log — Task Rollover ─────────────────────────────────────────────

async function testRollover() {
  console.log('\n[7] Daily Log — Task Rollover')

  await run('setup: create yesterday tasks that need rollover', async () => {
    const { body: t1 } = await api('POST', '/tasks', {
      title: `rollover_planned_${RUN_ID}`,
      status: 'planned',
      planned_date: YESTERDAY,
    })
    const { body: t2 } = await api('POST', '/tasks', {
      title: `rollover_in_progress_${RUN_ID}`,
      status: 'in_progress',
      planned_date: YESTERDAY,
    })
    assert(t1.id && t2.id, 'Tasks not created')
    state.rolloverTask1 = t1
    state.rolloverTask2 = t2
  })

  await run('POST /api/daily-log/:date/checkin with rollover_task_ids — moves tasks to today', async () => {
    const rollDate = `2099-03-${RUN_ID.slice(-2).padStart(2, '0') || '15'}`
    const { status, body } = await api('POST', `/daily-log/${rollDate}/checkin`, {
      intention: 'Get caught up',
      rollover_task_ids: [state.rolloverTask1.id, state.rolloverTask2.id],
    })
    assert(status === 200, `Expected 200, got ${status}`)
    state.rolloverDate = rollDate
  })

  await run('Rolled-over tasks have planned_date updated to check-in date', async () => {
    const { body: t1 } = await api('GET', `/tasks?planned_date=${state.rolloverDate}`)
    const ids = t1.map(t => t.id)
    assert(ids.includes(state.rolloverTask1.id), 'rolloverTask1 not moved to rolloverDate')
    assert(ids.includes(state.rolloverTask2.id), 'rolloverTask2 not moved to rolloverDate')
  })

  await run('Rolled-over tasks have status set to "planned"', async () => {
    const { body: all } = await api('GET', `/tasks?planned_date=${state.rolloverDate}`)
    for (const t of all) {
      if (t.id === state.rolloverTask1.id || t.id === state.rolloverTask2.id) {
        assert(t.status === 'planned', `Expected "planned", got "${t.status}" for task ${t.id}`)
      }
    }
  })

  await run('Empty rollover_task_ids — check-in succeeds with no rollover side-effects', async () => {
    const safeDate2 = `2099-04-${RUN_ID.slice(-2).padStart(2, '0') || '15'}`
    const { status } = await api('POST', `/daily-log/${safeDate2}/checkin`, {
      rollover_task_ids: [],
    })
    assert(status === 200, `Expected 200, got ${status}`)
  })
}

// ── 8. Daily Log — Check-Out ─────────────────────────────────────────────────

async function testCheckOut() {
  console.log('\n[8] Daily Log — Check-Out')

  const checkOutDate = `2099-05-${RUN_ID.slice(-2).padStart(2, '0') || '15'}`
  state.checkOutDate = checkOutDate

  await run('POST /api/daily-log/:date/checkout — creates log if none exists', async () => {
    const { status, body } = await api('POST', `/daily-log/${checkOutDate}/checkout`, {
      reflection_well: 'Great focus session',
      reflection_blocked: 'Slack notifications',
      reflection_carry: 'Finish PR review',
      mood_rating: 4,
    })
    assert(status === 200, `Expected 200, got ${status}`)
    assert(body.date === checkOutDate, `date mismatch: ${body.date}`)
    assert(body.checked_out_at !== null, 'checked_out_at should be set')
    assert(body.reflection_well === 'Great focus session', `reflection_well mismatch: ${body.reflection_well}`)
    assert(body.reflection_blocked === 'Slack notifications', `reflection_blocked mismatch`)
    assert(body.reflection_carry === 'Finish PR review', `reflection_carry mismatch`)
    assert(body.mood_rating === 4, `mood_rating should be 4, got ${body.mood_rating}`)
    state.checkOutLog = body
  })

  await run('GET /api/daily-log/:date — check-out data persists', async () => {
    const { body } = await api('GET', `/daily-log/${checkOutDate}`)
    assert(body.checked_out_at !== null, 'checked_out_at missing after checkout')
    assert(body.reflection_well === 'Great focus session', 'reflection_well not persisted')
    assert(body.mood_rating === 4, 'mood_rating not persisted')
  })

  await run('POST /api/daily-log/:date/checkout after checkin — updates existing log', async () => {
    // First check in
    await api('POST', `/daily-log/${state.checkInDate}/checkin`, { intention: 'Focus' })
    // Then check out
    const { status, body } = await api('POST', `/daily-log/${state.checkInDate}/checkout`, {
      reflection_well: 'Shipped the feature',
      mood_rating: 5,
    })
    assert(status === 200, `Expected 200, got ${status}`)
    assert(body.checked_in_at !== null, 'checked_in_at should be preserved')
    assert(body.checked_out_at !== null, 'checked_out_at should be set')
    assert(body.reflection_well === 'Shipped the feature', 'reflection_well mismatch')
    assert(body.mood_rating === 5, `mood_rating mismatch: ${body.mood_rating}`)
  })

  await run('POST /api/daily-log/:date/checkout — works with only some fields (nulls allowed)', async () => {
    const partialDate = `2099-06-${RUN_ID.slice(-2).padStart(2, '0') || '15'}`
    const { status, body } = await api('POST', `/daily-log/${partialDate}/checkout`, {
      reflection_well: 'Partial reflection',
    })
    assert(status === 200, `Expected 200, got ${status}`)
    assert(body.reflection_well === 'Partial reflection', 'reflection_well mismatch')
    assert(body.reflection_blocked === null, `reflection_blocked should be null, got ${body.reflection_blocked}`)
    assert(body.mood_rating === null, `mood_rating should be null, got ${body.mood_rating}`)
  })

  await run('mood_rating: validates edge values 1 and 5 are stored correctly', async () => {
    const date1 = `2099-07-01`
    const date5 = `2099-07-02`
    const { body: b1 } = await api('POST', `/daily-log/${date1}/checkout`, { mood_rating: 1 })
    const { body: b5 } = await api('POST', `/daily-log/${date5}/checkout`, { mood_rating: 5 })
    assert(b1.mood_rating === 1, `Expected 1, got ${b1.mood_rating}`)
    assert(b5.mood_rating === 5, `Expected 5, got ${b5.mood_rating}`)
  })
}

// ── 9. Daily Log — Reflection Auto-Save to Memories ─────────────────────────

async function testReflectionAutoSave() {
  console.log('\n[9] Daily Log — Reflection Auto-Save to Memories')

  const reflDate = `2099-08-${RUN_ID.slice(-2).padStart(2, '0') || '15'}`

  await run('Checkout with reflections — auto-saves a reflection_export memory', async () => {
    await api('POST', `/daily-log/${reflDate}/checkout`, {
      reflection_well: 'Good progress',
      reflection_blocked: 'Tech debt slowed me',
      reflection_carry: 'Write tests',
    })

    const { body: memories } = await api('GET', '/memories?type=reflection_export')
    const match = memories.find(m => m.date === reflDate)
    assert(match, `No reflection_export memory found for date ${reflDate}`)
    assert(match.type === 'reflection_export', `type should be reflection_export, got ${match.type}`)
    assert(match.pinned === 0, `reflection_export should not be pinned, got ${match.pinned}`)
    assert(match.content.includes('Good progress'), 'content missing reflection_well')
    assert(match.content.includes('Tech debt slowed me'), 'content missing reflection_blocked')
    assert(match.content.includes('Write tests'), 'content missing reflection_carry')
    state.reflectionMemory = match
  })

  await run('Checkout with no reflections — does NOT auto-save a memory', async () => {
    const emptyDate = `2099-09-${RUN_ID.slice(-2).padStart(2, '0') || '15'}`
    await api('POST', `/daily-log/${emptyDate}/checkout`, { mood_rating: 3 })
    const { body: memories } = await api('GET', '/memories?type=reflection_export')
    const match = memories.find(m => m.date === emptyDate)
    assert(!match, `Should NOT create a memory for empty reflections (found: ${JSON.stringify(match)})`)
  })

  await run('reflection_export memory content format is correct', async () => {
    const m = state.reflectionMemory
    assert(m.content.includes('What went well:'), 'Missing "What went well:" label')
    assert(m.content.includes('What got in the way:'), 'Missing "What got in the way:" label')
    assert(m.content.includes('What carries over:'), 'Missing "What carries over:" label')
  })
}

// ── 10. Memories — CRUD ──────────────────────────────────────────────────────

async function testMemoriesCRUD() {
  console.log('\n[10] Memories — CRUD')

  await run('POST /api/memories — creates pinned_note with defaults', async () => {
    const { status, body } = await api('POST', '/memories', {
      content: `Remember to submit Q1 report ${RUN_ID}`,
    })
    assert(status === 201, `Expected 201, got ${status}`)
    assert(body.id, 'Missing id')
    assert(body.type === 'pinned_note', `Expected "pinned_note", got "${body.type}"`)
    assert(body.content === `Remember to submit Q1 report ${RUN_ID}`, 'Content mismatch')
    assert(body.pinned === 0, `pinned should default to 0, got ${body.pinned}`)
    assert(body.created_at, 'Missing created_at')
    state.memory1 = body
  })

  await run('POST /api/memories — creates pinned memory', async () => {
    const { status, body } = await api('POST', '/memories', {
      content: `OKR deadline: March 31 ${RUN_ID}`,
      pinned: true,
    })
    assert(status === 201, `Expected 201, got ${status}`)
    assert(body.pinned === 1, `pinned should be 1, got ${body.pinned}`)
    state.memory2 = body
  })

  await run('POST /api/memories — creates memory with date', async () => {
    const { status, body } = await api('POST', '/memories', {
      content: `Dated memory ${RUN_ID}`,
      date: TODAY,
    })
    assert(status === 201, `Expected 201, got ${status}`)
    assert(body.date === TODAY, `date mismatch: ${body.date}`)
    state.memory3 = body
  })

  await run('POST /api/memories — 400 when content is missing', async () => {
    const { status, body } = await api('POST', '/memories', { type: 'pinned_note' })
    assert(status === 400, `Expected 400, got ${status}`)
    assert(body.error, 'Expected error message')
  })

  await run('POST /api/memories — 400 when content is empty string', async () => {
    const { status, body } = await api('POST', '/memories', { content: '   ' })
    assert(status === 400, `Expected 400, got ${status}`)
    assert(body.error, 'Expected error message')
  })

  await run('GET /api/memories — returns array including created memories', async () => {
    const { status, body } = await api('GET', '/memories')
    assert(status === 200, `Expected 200, got ${status}`)
    assert(Array.isArray(body), 'Expected array')
    const ids = body.map(m => m.id)
    assert(ids.includes(state.memory1.id), 'memory1 not in list')
    assert(ids.includes(state.memory2.id), 'memory2 not in list')
  })

  await run('GET /api/memories — ordered by created_at DESC (newest first)', async () => {
    const { body } = await api('GET', '/memories')
    const times = body.map(m => new Date(m.created_at).getTime())
    for (let i = 1; i < times.length; i++) {
      assert(times[i] <= times[i - 1], `Memories not sorted DESC at index ${i}`)
    }
  })

  await run('GET /api/memories?pinned=true — only returns pinned memories', async () => {
    const { body } = await api('GET', '/memories?pinned=true')
    for (const m of body) {
      assert(m.pinned === 1, `Non-pinned memory in results: ${m.pinned}`)
    }
    assert(body.some(m => m.id === state.memory2.id), 'memory2 (pinned) not in pinned results')
    assert(!body.some(m => m.id === state.memory1.id), 'memory1 (unpinned) should not be in pinned results')
  })

  await run('GET /api/memories?pinned=false — only returns unpinned memories', async () => {
    const { body } = await api('GET', '/memories?pinned=false')
    for (const m of body) {
      assert(m.pinned === 0, `Pinned memory in unpinned results: ${m.pinned}`)
    }
  })

  await run('GET /api/memories?type=pinned_note — only returns pinned_note type', async () => {
    const { body } = await api('GET', '/memories?type=pinned_note')
    for (const m of body) {
      assert(m.type === 'pinned_note', `Wrong type in results: ${m.type}`)
    }
  })

  await run('GET /api/memories?type=reflection_export — only returns reflection_export type', async () => {
    const { body } = await api('GET', '/memories?type=reflection_export')
    for (const m of body) {
      assert(m.type === 'reflection_export', `Wrong type: ${m.type}`)
    }
  })

  await run('PATCH /api/memories/:id — updates content', async () => {
    const newContent = `Updated content ${RUN_ID}`
    const { status, body } = await api('PATCH', `/memories/${state.memory1.id}`, {
      content: newContent,
    })
    assert(status === 200, `Expected 200, got ${status}`)
    assert(body.content === newContent, `content mismatch: ${body.content}`)
  })

  await run('PATCH /api/memories/:id — pins an unpinned memory', async () => {
    const { status, body } = await api('PATCH', `/memories/${state.memory1.id}`, { pinned: true })
    assert(status === 200, `Expected 200, got ${status}`)
    assert(body.pinned === 1, `pinned should be 1, got ${body.pinned}`)
  })

  await run('PATCH /api/memories/:id — unpins a pinned memory', async () => {
    const { status, body } = await api('PATCH', `/memories/${state.memory2.id}`, { pinned: false })
    assert(status === 200, `Expected 200, got ${status}`)
    assert(body.pinned === 0, `pinned should be 0, got ${body.pinned}`)
  })

  await run('PATCH /api/memories/:id — 404 for unknown id', async () => {
    const { status, body } = await api('PATCH', '/memories/nonexistent-id', { content: 'x' })
    assert(status === 404, `Expected 404, got ${status}`)
    assert(body.error, 'Expected error message')
  })

  await run('PATCH /api/memories/:id — 400 when no valid fields provided', async () => {
    const { status, body } = await api('PATCH', `/memories/${state.memory1.id}`, { unknown: 'x' })
    assert(status === 400, `Expected 400, got ${status}`)
    assert(body.error, 'Expected error message')
  })

  await run('DELETE /api/memories/:id — deletes memory (204)', async () => {
    const { status } = await api('DELETE', `/memories/${state.memory3.id}`)
    assert(status === 204, `Expected 204, got ${status}`)
  })

  await run('DELETE /api/memories/:id — deleted memory no longer in GET', async () => {
    const { body } = await api('GET', '/memories')
    assert(!body.some(m => m.id === state.memory3.id), 'Deleted memory still appears in list')
  })

  await run('DELETE /api/memories/:id — 404 for unknown id', async () => {
    const { status, body } = await api('DELETE', '/memories/nonexistent-id')
    assert(status === 404, `Expected 404, got ${status}`)
    assert(body.error, 'Expected error message')
  })
}

// ── 11. Data Persistence — Cross-Request ─────────────────────────────────────

async function testDataPersistence() {
  console.log('\n[11] Data Persistence')

  await run('Task created in earlier test is still retrievable by ID via filter', async () => {
    const { body } = await api('GET', `/tasks?planned_date=${TODAY}`)
    // task2 was created with planned_date=TODAY
    assert(body.some(t => t.id === state.task2.id), 'task2 not found via planned_date filter')
  })

  await run('Label created via task persists across requests', async () => {
    const { body } = await api('GET', '/labels')
    assert(body.some(l => l.name === `testlabel_${RUN_ID}`), `testlabel_${RUN_ID} missing from labels`)
  })

  await run('Daily log created during check-in persists for later checkout', async () => {
    const { body } = await api('GET', `/daily-log/${state.checkInDate}`)
    assert(body.checked_in_at !== null, 'check-in data not persisted')
  })

  await run('Reflection exported to memories is retrievable after creation', async () => {
    const { body } = await api('GET', '/memories?type=reflection_export')
    assert(body.some(m => m.id === state.reflectionMemory.id), 'reflection memory not retrievable')
  })
}

// ── 12. Edge Cases & Boundary Conditions ────────────────────────────────────

async function testEdgeCases() {
  console.log('\n[12] Edge Cases & Boundary Conditions')

  await run('Task title with special characters is stored and returned correctly', async () => {
    const title = `Task "with" <special> & chars ${RUN_ID}`
    const { body } = await api('POST', '/tasks', { title })
    assert(body.title === title, `Title mismatch: ${body.title}`)
    state.specialTask = body
  })

  await run('Task notes can contain multiline markdown', async () => {
    const notes = `# Heading\n- item 1\n- item 2\n\nhttps://example.com`
    const { body } = await api('PATCH', `/tasks/${state.task2.id}`, { notes })
    assert(body.notes === notes, `Notes not stored correctly`)
  })

  await run('time_estimate of 0 is stored as 0 (not null)', async () => {
    const { body } = await api('PATCH', `/tasks/${state.task2.id}`, { time_estimate: 0 })
    assert(body.time_estimate === 0, `Expected 0, got ${body.time_estimate}`)
  })

  await run('time_actual accumulates correctly via PATCH', async () => {
    await api('PATCH', `/tasks/${state.task2.id}`, { time_actual: 15 })
    await api('PATCH', `/tasks/${state.task2.id}`, { time_actual: 45 })
    const { body } = await api('GET', `/tasks`)
    const t = body.find(t => t.id === state.task2.id)
    assert(t.time_actual === 45, `Expected 45 (last PATCH wins), got ${t.time_actual}`)
  })

  await run('Daily log mood_rating of null is accepted', async () => {
    const date = `2099-10-${RUN_ID.slice(-2).padStart(2, '0') || '15'}`
    const { body } = await api('POST', `/daily-log/${date}/checkout`, {
      reflection_well: 'Fine',
      mood_rating: null,
    })
    assert(body.mood_rating === null, `Expected null, got ${body.mood_rating}`)
  })

  await run('Memory content is trimmed on creation', async () => {
    const { body } = await api('POST', '/memories', { content: `  spaces around  ` })
    assert(body.content === 'spaces around', `Expected trimmed content, got "${body.content}"`)
    state.trimmedMemory = body
  })

  await run('GET /api/tasks with no results for a specific filter returns empty array', async () => {
    const { status, body } = await api('GET', '/tasks?label=nonexistent_label_xyz_999')
    assert(status === 200, `Expected 200, got ${status}`)
    assert(Array.isArray(body), 'Expected array')
    assert(body.length === 0, `Expected empty array, got ${body.length} items`)
  })

  // Cleanup test tasks
  await run('Cleanup: delete tasks created for edge case tests', async () => {
    await api('DELETE', `/tasks/${state.specialTask.id}`)
    await api('DELETE', `/memories/${state.trimmedMemory.id}`)
    // Verify
    const { body } = await api('GET', '/tasks')
    assert(!body.some(t => t.id === state.specialTask.id), 'specialTask not deleted')
  })
}

// ─── Clean ────────────────────────────────────────────────────────────────────

async function cleanDatabase() {
  const { DatabaseSync } = require('node:sqlite')
  const path = require('path')
  const os = require('os')

  const db = new DatabaseSync(path.join(os.homedir(), '.focal', 'app.db'))
  db.exec('DELETE FROM tasks')
  db.exec('DELETE FROM daily_logs')
  db.exec('DELETE FROM memories')
  db.exec('DELETE FROM labels')
  db.close()
}

// ─── Runner ───────────────────────────────────────────────────────────────────

async function main() {
  console.log('╔══════════════════════════════════════════════════════════════╗')
  console.log('║        Focal Phase 1 — API Functionality Test Suite         ║')
  console.log('╚══════════════════════════════════════════════════════════════╝')
  console.log(`  Server: ${BASE}`)
  console.log(`  Run ID: ${RUN_ID}  |  Today: ${TODAY}`)
  if (CLEAN) console.log('  Mode:   --clean (database will be wiped after tests)')

  // Verify server is up before running tests
  try {
    const res = await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(3000) })
    if (!res.ok) throw new Error(`Health check failed: ${res.status}`)
  } catch (err) {
    console.error('\n✗ Cannot reach server at', BASE)
    console.error('  Make sure the server is running: npm run server')
    console.error(' ', err.message)
    process.exit(1)
  }

  await testHealth()
  await testTasksCRUD()
  await testTasksFiltering()
  await testStatusLifecycle()
  await testLabels()
  await testCheckIn()
  await testRollover()
  await testCheckOut()
  await testReflectionAutoSave()
  await testMemoriesCRUD()
  await testDataPersistence()
  await testEdgeCases()

  const total = passed + failed
  console.log('\n' + '─'.repeat(64))
  console.log(`  Results: ${passed}/${total} passed  |  ${failed} failed`)

  if (failures.length > 0) {
    console.log('\n  Failed tests:')
    for (const f of failures) {
      console.log(`    ✗ ${f.name}`)
      console.log(`      ${f.error}`)
    }
  }

  console.log('─'.repeat(64))

  if (CLEAN) {
    console.log('\n  Cleaning database...')
    try {
      cleanDatabase()
      console.log('  ✓ All tables cleared (tasks, daily_logs, memories, labels)')
    } catch (err) {
      console.error(`  ✗ Clean failed: ${err.message}`)
    }
  }

  if (failed > 0) process.exit(1)
}

main().catch(err => {
  console.error('\nUnhandled error:', err)
  process.exit(1)
})
