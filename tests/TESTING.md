# Focal — Phase 1 API Test Suite

Covers all backend functionality for Phase 1 (MVP): tasks, daily log, memories, and labels. No external test framework — runs with plain Node.js against the live Express server.

---

## Prerequisites

- Node.js 18+ (native `fetch` required)
- Dependencies installed: `npm install`

---

## How to Run

**Step 1 — start the API server** (in one terminal):

```bash
npm run server
```

The server starts on `http://localhost:3001`. You should see:

```text
Focal API server running on http://localhost:3001
```

**Step 2 — run the tests** (in a second terminal):

```bash
node tests/api.test.cjs
```

If the server is not running, the test runner will exit immediately with a clear error:

```text
✗ Cannot reach server at http://localhost:3001/api
  Make sure the server is running: npm run server
```

---

## Cleaning the Database After Tests

Pass `--clean` to wipe all rows from every table once the test run completes:

```bash
node tests/api.test.cjs --clean
```

When the flag is active, the header will confirm the mode:

```text
  Mode:   --clean (database will be wiped after tests)
```

And after the results summary:

```text
  Cleaning database...
  ✓ All tables cleared (tasks, daily_logs, memories, labels)
```

The clean runs directly against `~/.focal/app.db` using the same SQLite driver as the server (`node:sqlite`). It truncates all four tables — `tasks`, `daily_logs`, `memories`, `labels` — but leaves the schema and indexes intact, so the server restarts cleanly without needing to recreate the database.

> **Note:** `--clean` wipes the entire database, not just test data. Do not use it if you have real tasks or notes you want to keep.

---

## Expected Output

All 87 tests should pass:

```text
╔══════════════════════════════════════════════════════════════╗
║        Focal Phase 1 — API Functionality Test Suite         ║
╚══════════════════════════════════════════════════════════════╝
  Server: http://localhost:3001/api
  Run ID: <unique>  |  Today: 2026-03-16

[1] Health Check
  ✓ GET /api/health returns 200

[2] Tasks — CRUD
  ✓ POST /api/tasks — creates task with title only (defaults to backlog)
  ✓ POST /api/tasks — creates task with all fields
  ✓ POST /api/tasks — 400 when title is missing
  ✓ POST /api/tasks — 400 when title is empty string
  ✓ POST /api/tasks — trims whitespace from title
  ✓ GET /api/tasks — returns array including created tasks
  ✓ GET /api/tasks — ordered by created_at ASC
  ✓ PATCH /api/tasks/:id — updates single field
  ✓ PATCH /api/tasks/:id — updates multiple fields
  ✓ PATCH /api/tasks/:id — updated_at advances after update
  ✓ PATCH /api/tasks/:id — 404 for unknown id
  ✓ PATCH /api/tasks/:id — 400 when no valid fields provided
  ✓ PATCH /api/tasks/:id — can null out optional fields
  ✓ DELETE /api/tasks/:id — deletes task (204)
  ✓ DELETE /api/tasks/:id — deleted task no longer in GET /tasks
  ✓ DELETE /api/tasks/:id — 404 for unknown id

[3] Tasks — Filtering
  ✓ setup: create backlog task for filter tests
  ✓ setup: create planned task for today
  ✓ setup: create done task
  ✓ GET /api/tasks?status=backlog — only returns backlog tasks
  ✓ GET /api/tasks?status=done — only returns done tasks
  ✓ GET /api/tasks?planned_date=<today> — returns only today's tasks
  ✓ GET /api/tasks?planned_date=null — returns tasks with no planned date
  ✓ GET /api/tasks?label=... — filters by label
  ✓ GET /api/tasks?status=planned&planned_date=TODAY — combined filters work

[4] Tasks — Status Lifecycle
  ✓ setup: create lifecycle task
  ✓ PATCH status: backlog → planned
  ✓ PATCH status: planned → in_progress
  ✓ PATCH status: in_progress → done
  ✓ PATCH status: done → cancelled
  ✓ PATCH status: cancelled → backlog (re-open)

[5] Labels
  ✓ GET /api/labels — returns array
  ✓ POST /api/labels — creates label with default color
  ✓ POST /api/labels — creates label with custom color
  ✓ Auto-create label via POST /api/tasks — label appears in GET /api/labels
  ✓ Auto-create label does not duplicate existing label
  ✓ GET /api/labels — labels list includes auto-created labels from tasks

[6] Daily Log — Check-In
  ✓ GET /api/daily-log/:date — returns empty stub for unknown date
  ✓ POST /api/daily-log/:date/checkin — creates log entry
  ✓ GET /api/daily-log/:date — returns created log entry
  ✓ POST /api/daily-log/:date/checkin — idempotent: re-check-in updates existing log
  ✓ POST /api/daily-log/:date/checkin — works without intention (null)

[7] Daily Log — Task Rollover
  ✓ setup: create yesterday tasks that need rollover
  ✓ POST /api/daily-log/:date/checkin with rollover_task_ids — moves tasks to today
  ✓ Rolled-over tasks have planned_date updated to check-in date
  ✓ Rolled-over tasks have status set to "planned"
  ✓ Empty rollover_task_ids — check-in succeeds with no rollover side-effects

[8] Daily Log — Check-Out
  ✓ POST /api/daily-log/:date/checkout — creates log if none exists
  ✓ GET /api/daily-log/:date — check-out data persists
  ✓ POST /api/daily-log/:date/checkout after checkin — updates existing log
  ✓ POST /api/daily-log/:date/checkout — works with only some fields (nulls allowed)
  ✓ mood_rating: validates edge values 1 and 5 are stored correctly

[9] Daily Log — Reflection Auto-Save to Memories
  ✓ Checkout with reflections — auto-saves a reflection_export memory
  ✓ Checkout with no reflections — does NOT auto-save a memory
  ✓ reflection_export memory content format is correct

[10] Memories — CRUD
  ✓ POST /api/memories — creates pinned_note with defaults
  ✓ POST /api/memories — creates pinned memory
  ✓ POST /api/memories — creates memory with date
  ✓ POST /api/memories — 400 when content is missing
  ✓ POST /api/memories — 400 when content is empty string
  ✓ GET /api/memories — returns array including created memories
  ✓ GET /api/memories — ordered by created_at DESC (newest first)
  ✓ GET /api/memories?pinned=true — only returns pinned memories
  ✓ GET /api/memories?pinned=false — only returns unpinned memories
  ✓ GET /api/memories?type=pinned_note — only returns pinned_note type
  ✓ GET /api/memories?type=reflection_export — only returns reflection_export type
  ✓ PATCH /api/memories/:id — updates content
  ✓ PATCH /api/memories/:id — pins an unpinned memory
  ✓ PATCH /api/memories/:id — unpins a pinned memory
  ✓ PATCH /api/memories/:id — 404 for unknown id
  ✓ PATCH /api/memories/:id — 400 when no valid fields provided
  ✓ DELETE /api/memories/:id — deletes memory (204)
  ✓ DELETE /api/memories/:id — deleted memory no longer in GET
  ✓ DELETE /api/memories/:id — 404 for unknown id

[11] Data Persistence
  ✓ Task created in earlier test is still retrievable by ID via filter
  ✓ Label created via task persists across requests
  ✓ Daily log created during check-in persists for later checkout
  ✓ Reflection exported to memories is retrievable after creation

[12] Edge Cases & Boundary Conditions
  ✓ Task title with special characters is stored and returned correctly
  ✓ Task notes can contain multiline markdown
  ✓ time_estimate of 0 is stored as 0 (not null)
  ✓ time_actual accumulates correctly via PATCH
  ✓ Daily log mood_rating of null is accepted
  ✓ Memory content is trimmed on creation
  ✓ GET /api/tasks with no results for a specific filter returns empty array
  ✓ Cleanup: delete tasks created for edge case tests

────────────────────────────────────────────────────────────────
  Results: 87/87 passed  |  0 failed
────────────────────────────────────────────────────────────────
```

---

## Test Suites

### [1] Health Check (1 test)

Verifies the server is reachable and returns `{ status: "ok" }`.

| Test | Endpoint | What's checked |
| --- | --- | --- |
| GET /api/health returns 200 | `GET /api/health` | Status 200, body `{ status: "ok" }` |

---

### [2] Tasks — CRUD (17 tests)

Full create / read / update / delete coverage for the tasks resource.

| Test | Endpoint | What's checked |
| --- | --- | --- |
| Create task with title only | `POST /api/tasks` | Status 201, defaults: status=backlog, all optional fields null |
| Create task with all fields | `POST /api/tasks` | All fields stored exactly: status, deadline, time_estimate, time_actual, notes, label, planned_date |
| 400 when title is missing | `POST /api/tasks` | Status 400 + error message |
| 400 when title is empty string | `POST /api/tasks` | Whitespace-only title rejected with 400 |
| Trims whitespace from title | `POST /api/tasks` | Leading/trailing spaces removed before storage |
| Returns array including created tasks | `GET /api/tasks` | Both newly created tasks present by ID |
| Ordered by created_at ASC | `GET /api/tasks` | All returned tasks in ascending creation order |
| Updates single field | `PATCH /api/tasks/:id` | Only the patched field changes; others preserved |
| Updates multiple fields | `PATCH /api/tasks/:id` | time_estimate, deadline, label all updated in one call |
| updated_at advances after update | `PATCH /api/tasks/:id` | updated_at timestamp is strictly greater than before |
| 404 for unknown id | `PATCH /api/tasks/:id` | Status 404 + error message |
| 400 when no valid fields | `PATCH /api/tasks/:id` | Unrecognised fields rejected with 400 |
| Can null out optional fields | `PATCH /api/tasks/:id` | Passing `null` for deadline/notes stores NULL |
| Deletes task (204) | `DELETE /api/tasks/:id` | Status 204, no body |
| Deleted task no longer in GET | `GET /api/tasks` | ID absent from subsequent list |
| 404 for unknown delete | `DELETE /api/tasks/:id` | Status 404 + error message |

---

### [3] Tasks — Filtering (7 tests)

Query parameter filtering — individual and combined.

| Test | Query | What's checked |
| --- | --- | --- |
| Filter by status=backlog | `?status=backlog` | All results have status=backlog |
| Filter by status=done | `?status=done` | All results have status=done |
| Filter by planned_date=today | `?planned_date=<date>` | All results match the exact date |
| Filter by planned_date=null | `?planned_date=null` | All results have planned_date=NULL |
| Filter by label | `?label=<name>` | All results share the same label; at least 2 returned |
| Combined status + planned_date | `?status=planned&planned_date=<date>` | Both constraints enforced simultaneously |

---

### [4] Tasks — Status Lifecycle (6 tests)

Walks a single task through every valid status transition, including re-opening a cancelled task.

```text
backlog → planned → in_progress → done → cancelled → backlog
```

Each step verifies the PATCH returns 200 and the new status is stored correctly.

---

### [5] Labels (6 tests)

Auto-creation from tasks and manual creation via the labels endpoint.

| Test | What's checked |
| --- | --- |
| GET /api/labels returns array | 200 + array response |
| Manual create — default color | Created with `#6366f1` when no color given |
| Manual create — custom color | Custom hex color stored exactly |
| Auto-create via task creation | Label created alongside task appears in `/api/labels` |
| No duplicates on auto-create | Creating a second task with an existing label doesn't add a duplicate row |
| Labels from earlier tests persist | Labels auto-created in suite [2] still present |

---

### [6] Daily Log — Check-In (5 tests)

Check-in flow: fetching an unknown date, creating a log, idempotency, and optional intention.

| Test | What's checked |
| --- | --- |
| Empty stub for unknown date | Returns a zero-value object (all nulls, id=null) for a date with no record |
| Creates log entry | checked_in_at is set, intention is stored, id is assigned |
| Returns created log entry | GET returns the same data written by POST |
| Idempotent re-check-in | A second check-in on the same date updates the existing row (same id) |
| Works without intention | `intention: null` is accepted; checked_in_at still set |

---

### [7] Daily Log — Task Rollover (5 tests)

The rollover mechanism that moves unfinished tasks from a prior date into a new check-in.

| Test | What's checked |
| --- | --- |
| Setup: create rollover tasks | Two tasks with yesterday's planned_date created (statuses: planned, in_progress) |
| Check-in with rollover_task_ids | POST succeeds with task IDs passed in the body |
| planned_date updated to check-in date | Both tasks now have the new date as their planned_date |
| Status set to "planned" | Rolled-over tasks are normalised to "planned" regardless of prior status |
| Empty rollover_task_ids | Passing `[]` is a no-op; check-in still succeeds |

---

### [8] Daily Log — Check-Out (5 tests)

Check-out flow: all reflection fields, partial fields, mood rating edge values.

| Test | What's checked |
| --- | --- |
| Creates log if none exists | Can check out a date that was never checked in |
| Check-out data persists | GET after POST returns reflection_well, reflection_blocked, reflection_carry, mood_rating |
| Updates existing log after check-in | checked_in_at preserved; checked_out_at added |
| Partial fields (nulls allowed) | Only reflection_well provided; others stored as NULL |
| Mood rating edge values 1 and 5 | Both extremes stored correctly |

---

### [9] Daily Log — Reflection Auto-Save to Memories (3 tests)

When a check-out includes reflection text, the server automatically writes a `reflection_export` entry to the memories table.

| Test | What's checked |
| --- | --- |
| Auto-saves a reflection_export memory | A `type=reflection_export` memory is created, linked to the checkout date |
| No memory created for empty reflections | Checkout with only mood_rating (no text fields) does not write a memory |
| Content format is correct | Memory content contains "What went well:", "What got in the way:", "What carries over:" labels |

---

### [10] Memories — CRUD (19 tests)

Full create / read / update / delete coverage for the memories resource, including pin/unpin and type filtering.

| Test | What's checked |
| --- | --- |
| Create with defaults | type=pinned_note, pinned=0 |
| Create pinned memory | pinned=1 stored |
| Create with date | date field stored |
| 400 on missing content | Error returned |
| 400 on empty content | Whitespace-only rejected |
| List includes created memories | IDs present in GET response |
| Ordered DESC by created_at | Newest memories first |
| Filter pinned=true | Only pinned=1 results |
| Filter pinned=false | Only pinned=0 results |
| Filter type=pinned_note | Only that type |
| Filter type=reflection_export | Only that type |
| Update content | New content stored |
| Pin unpinned memory | pinned flips 0→1 |
| Unpin pinned memory | pinned flips 1→0 |
| 404 on update unknown id | Error returned |
| 400 when no valid fields | Error returned |
| Delete memory (204) | Status 204, no body |
| Deleted memory absent from GET | ID no longer in list |
| 404 on delete unknown id | Error returned |

---

### [11] Data Persistence (4 tests)

Cross-request consistency — data written in earlier suites is still retrievable here, confirming SQLite writes are durable within a server session.

| Test | What's verified |
| --- | --- |
| Task retrievable by planned_date filter | task2 (created in suite [2]) still returned |
| Label persists across requests | testlabel (auto-created in suite [2]) still in /api/labels |
| Daily log persists from check-in | Log written in suite [6] still has checked_in_at set |
| Reflection memory still retrievable | reflection_export created in suite [9] still in /api/memories |

---

### [12] Edge Cases & Boundary Conditions (8 tests)

Unusual but valid inputs that could trip up serialization, type handling, or cleanup.

| Test | What's checked |
| --- | --- |
| Special characters in title | `"`, `<`, `>`, `&` stored and returned without corruption |
| Multiline markdown notes | Newlines and URLs stored verbatim |
| time_estimate=0 is not null | Integer 0 distinct from NULL |
| time_actual overwrites on PATCH | Last PATCH value wins (no accumulation side-effect) |
| mood_rating=null accepted | Explicit null stored as NULL |
| Memory content trimmed | Leading/trailing spaces removed on creation |
| Empty filter returns empty array | 200 + `[]` for a label with no matches |
| Cleanup | Test-only tasks and memories deleted; absence confirmed |

---

## Notes

- Each run uses a unique `RUN_ID` (timestamp-based) to namespace test data, so runs do not interfere with each other or with real user data in `~/.focal/app.db`.
- Future dates (`2099-xx-xx`) are used for daily log tests to avoid colliding with any real check-ins.
- The test runner exits with code `1` if any test fails, making it suitable for CI.
