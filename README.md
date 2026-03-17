# Focal — App Specification

A local-first daily planner for personal use. Runs entirely on your machine with no subscription or cloud dependency.

---

## Table of Contents

1. [Overview](#overview)
2. [Tech Stack](#tech-stack)
3. [Core Features](#core-features)
4. [Data Models](#data-models)
5. [UI Layout & Screens](#ui-layout--screens)
6. [Google Calendar Integration](#google-calendar-integration)
7. [Retainable Memory](#retainable-memory)
8. [Daily Check-In / Check-Out](#daily-check-in--check-out)
9. [Storage Architecture](#storage-architecture)
10. [API / Backend Routes](#api--backend-routes)
11. [Out of Scope](#out-of-scope)
12. [Future Considerations](#future-considerations)

---

## Overview

Focal is a lightweight, offline-first daily planning app for personal use. It provides a structured daily planning workflow — check-in, task management with time tracking, calendar visibility, and end-of-day reflection — without any cloud subscription, team features, or external data sharing.

**Goals:**
- Fast, keyboard-friendly daily planning ritual
- Full task lifecycle: create → plan → work → reflect
- Read-only Google Calendar overlay to inform time blocking
- Persistent memory so context carries across days

---

## Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Runtime | Node.js (via Electron) | Local app, filesystem access, no server needed |
| Frontend | React + TypeScript | Component-driven UI, strong typing |
| Styling | Tailwind CSS | Rapid, consistent styling |
| Backend (in-process) | Electron main process + SQLite via `better-sqlite3` | Zero-config local DB |
| Calendar API | Google Calendar API v3 (OAuth 2.0) | Read-only event fetching |
| State management | Zustand | Lightweight, no boilerplate |
| Build | Vite + Electron Forge | Fast HMR in dev, clean packaging |

> **Alternative (if Electron is too heavy):** A local Express server + React SPA, accessed via `localhost:3000` in the browser. SQLite backend stays the same. This is the recommended fallback for lower resource usage.

---

## Core Features

### 1. Task Management

Each task is a first-class record with the following fields:

| Field | Type | Description |
|---|---|---|
| `id` | UUID | Primary key |
| `title` | string | Required. Short task name |
| `status` | enum | `backlog` \| `planned` \| `in_progress` \| `done` \| `cancelled` |
| `deadline` | date (nullable) | Target completion date |
| `time_estimate` | integer (minutes, nullable) | Planned duration |
| `time_actual` | integer (minutes, nullable) | Recorded time spent |
| `notes` | markdown text (nullable) | Free-form notes; links auto-detected and rendered |
| `label` | string (nullable) | User-defined category tag (e.g. "work", "health") |
| `planned_date` | date (nullable) | The day this task is scheduled for |
| `created_at` | timestamp | Auto-set on creation |
| `updated_at` | timestamp | Auto-updated on save |

**Task interactions:**
- Create via a quick-add input (keyboard shortcut `N`)
- Inline edit all fields directly in the task card
- Drag tasks between Backlog and Today columns
- Mark done with a single click/checkbox
- Timer button to start/stop `time_actual` tracking in real time
- Bulk reschedule: move undone tasks from yesterday to today on check-in

### 2. Calendar Blocking (Read-Only)

- Displays Google Calendar events alongside tasks in a daily timeline view
- Events are **read from** Google Calendar but never written back
- Lets you visually time-block your day around existing meetings
- Events shown: title, time range, calendar color
- Refresh cadence: on app open + manual refresh button

### 3. Retainable Memory

- A persistent, append-only memory store that carries context day to day
- Surfaced in the check-in screen as a "Memory" sidebar panel
- Types of retained data:
  - **Daily reflections** — exported from each check-out
  - **Recurring notes** — user-pinned notes that persist indefinitely
  - **Labels history** — all labels ever used, for autocomplete
  - **Stats** — rolling task completion rate, average actual vs estimate
- Memory is stored in SQLite and is fully exportable to Markdown

### 4. Daily Check-In

Triggered on first open of the day (or manually via sidebar button).

**Check-In Flow:**
1. **Yesterday's summary** — shows tasks that were planned but not completed; prompts to roll them over, reschedule, or cancel
2. **Memory snapshot** — surfaces any pinned notes and yesterday's reflection
3. **Plan today** — drag or assign tasks from the backlog to today's date; see calendar events alongside to avoid conflicts
4. **Intention prompt** — optional free-text: "What is the most important thing to finish today?"
5. Confirm → enters the main daily view

### 5. Daily Check-Out

Triggered manually at end of day or via a reminder (configurable time).

**Check-Out Flow:**
1. **Today's summary** — auto-generated: tasks completed vs planned, total time tracked
2. **Reflection prompt** — free-text fields:
   - "What went well?"
   - "What got in the way?"
   - "What carries over?"
3. **Mood/energy rating** — optional 1–5 scale
4. Save → reflection is written to the Memory store; day is marked complete

---

## Data Models

```
tasks
  id            TEXT PRIMARY KEY
  title         TEXT NOT NULL
  status        TEXT NOT NULL DEFAULT 'backlog'
  deadline      TEXT (ISO date, nullable)
  time_estimate INTEGER (minutes, nullable)
  time_actual   INTEGER (minutes, nullable)
  notes         TEXT (nullable)
  label         TEXT (nullable)
  planned_date  TEXT (ISO date, nullable)
  created_at    TEXT NOT NULL
  updated_at    TEXT NOT NULL

daily_logs
  id            TEXT PRIMARY KEY
  date          TEXT NOT NULL UNIQUE (ISO date)
  intention     TEXT (nullable)
  checked_in_at TEXT (nullable)
  checked_out_at TEXT (nullable)
  reflection_well    TEXT (nullable)
  reflection_blocked TEXT (nullable)
  reflection_carry   TEXT (nullable)
  mood_rating   INTEGER (1-5, nullable)

memories
  id            TEXT PRIMARY KEY
  type          TEXT NOT NULL  -- 'pinned_note' | 'reflection_export' | 'system'
  content       TEXT NOT NULL
  date          TEXT (ISO date, nullable)
  pinned        INTEGER NOT NULL DEFAULT 0  -- boolean
  created_at    TEXT NOT NULL

labels
  name          TEXT PRIMARY KEY
  color         TEXT (hex, nullable)
  created_at    TEXT NOT NULL

calendar_cache
  id            TEXT PRIMARY KEY  -- Google event ID
  calendar_id   TEXT NOT NULL
  title         TEXT NOT NULL
  start_time    TEXT NOT NULL (ISO datetime)
  end_time      TEXT NOT NULL (ISO datetime)
  color         TEXT (nullable)
  fetched_at    TEXT NOT NULL
```

---

## UI Layout & Screens

### Main Daily View

```
┌─────────────────────────────────────────────────────────────────┐
│  [≡ Menu]   Mon, March 16          [Check In]   [Check Out]     │
├──────────────┬──────────────────────────────┬───────────────────┤
│              │  TODAY                       │  CALENDAR         │
│  BACKLOG     │  ┌──────────────────────┐    │  8:00  ─────────  │
│              │  │ ○ Write report   30m │    │        Meeting A  │
│  + Add task  │  │ ○ Review PR      15m │    │  9:00  ─────────  │
│  ─────────── │  │ ✓ Morning standup    │    │                   │
│  Task C      │  └──────────────────────┘    │ 10:00             │
│  Task D      │                              │ 11:00  ─────────  │
│  Task E      │  + Add to today              │         1:1 sync   │
│              │                              │ 12:00             │
│              │                              │  1:00             │
└──────────────┴──────────────────────────────┴───────────────────┘
```

### Task Card (expanded)

```
┌──────────────────────────────────────────────────┐
│  [●] Write quarterly report            [⏱ 0:00] │
│  Label: [work ▼]   Deadline: [Mar 20]            │
│  Estimate: [60m]   Actual: [35m]                 │
│  ─────────────────────────────────────────────── │
│  Notes:                                          │
│  Outline in Notion: https://notion.so/...        │
│  - Include Q1 metrics                            │
│  - Ask Sarah for headcount numbers               │
└──────────────────────────────────────────────────┘
```

### Memory Panel (sidebar)

```
┌──────────────────────────────┐
│  MEMORY                  [+] │
│  ─────────────────────────── │
│  📌 Pinned                   │
│  > Team retro is March 24    │
│  > OKR deadline: March 31    │
│  ─────────────────────────── │
│  Yesterday (Mar 15)          │
│  Completed 4/6 tasks.        │
│  "Got blocked on infra..."   │
└──────────────────────────────┘
```

---

## Google Calendar Integration

### Auth Flow

1. User clicks "Connect Google Calendar" in Settings
2. App opens OAuth 2.0 consent screen in browser (using Google's installed-app flow with `urn:ietf:wg:oauth:2.0:oob` or localhost redirect)
3. Tokens stored encrypted in local app config (`~/.focal/config.json`)
4. Access token auto-refreshed using stored refresh token

### Scopes Required

```
https://www.googleapis.com/auth/calendar.readonly
```

### Fetch Strategy

- On app launch: fetch events for ±7 days around today
- Cache results in `calendar_cache` table with `fetched_at`
- Manual "Refresh" button for on-demand sync
- No write operations to Google Calendar

### Setup Requirements

User must create a Google Cloud project and provide:
- `client_id`
- `client_secret`

Entered once in Settings. Stored in local config.

---

## Retainable Memory

Memory is not AI-generated — it is structured data derived from the user's own inputs.

**Sources:**
- Check-out reflections → auto-saved to `memories` as `reflection_export`
- Intention from check-in → stored in `daily_logs`
- User-created pinned notes → stored in `memories` with `pinned = 1`

**Surfaced in:**
- Check-in screen: last 3 reflections + all pinned notes
- Memory sidebar (accessible any time via keyboard shortcut `M`)

**Export:**
- Settings → Export Memory → generates a `memory-export-YYYY-MM-DD.md` file

---

## Daily Check-In / Check-Out

### Check-In Triggers

- Automatic: first app open of the day when `daily_logs.checked_in_at` for today is null
- Manual: "Check In" button in header

### Check-Out Triggers

- Manual only: "Check Out" button in header
- Optional: configurable daily reminder notification (Electron notification API)

### Rollover Logic

On check-in, tasks meeting these criteria are surfaced for rollover:
- `planned_date` = yesterday
- `status` IN (`planned`, `in_progress`)

User choices per task:
- **Roll over** → `planned_date` = today
- **Reschedule** → pick new date
- **Cancel** → `status` = `cancelled`

---

## Storage Architecture

All data lives locally in:

```
~/.focal/
  app.db          ← SQLite database (all task, memory, calendar data)
  config.json     ← Google OAuth tokens, user preferences
  exports/        ← Markdown exports (memory, reflections)
```

No network calls except Google Calendar API. No telemetry. No accounts.

---

## API / Backend Routes

> In the Electron architecture, these are IPC calls from the renderer to the main process. In the Express fallback, these are REST endpoints.

| Method | Route | Description |
|---|---|---|
| GET | `/tasks` | List tasks; filter by `status`, `planned_date`, `label` |
| POST | `/tasks` | Create task |
| PATCH | `/tasks/:id` | Update task fields |
| DELETE | `/tasks/:id` | Delete task |
| GET | `/tasks/:id/timer/start` | Start real-time timer |
| GET | `/tasks/:id/timer/stop` | Stop timer, write `time_actual` |
| GET | `/daily-log/:date` | Get check-in/check-out record for a date |
| POST | `/daily-log/:date/checkin` | Save check-in data |
| POST | `/daily-log/:date/checkout` | Save check-out reflection |
| GET | `/memories` | List memories; filter by `type`, `pinned` |
| POST | `/memories` | Create pinned note |
| DELETE | `/memories/:id` | Delete memory |
| GET | `/calendar/events` | Return cached calendar events for date range |
| POST | `/calendar/refresh` | Trigger Google Calendar re-fetch |
| GET | `/labels` | List all labels |
| GET | `/settings` | Return app config (tokens redacted) |
| PATCH | `/settings` | Update preferences |

---

## Out of Scope

The following are intentionally excluded from v1:

- Writing events back to Google Calendar
- Team/collaboration features
- Mobile app
- AI-generated summaries or suggestions
- Integrations beyond Google Calendar (Slack, Linear, GitHub, etc.)
- Cloud sync or backup
- Recurring tasks
- Sub-tasks or task dependencies
- Multiple users / accounts

---

## Future Considerations

These may be worth adding in v2 if the core workflow proves valuable:

- **AI-powered check-in/out:** Use the Claude API to generate daily summaries, surface patterns, or suggest priorities from memory
- **Recurring tasks:** Simple RRULE-based recurrence
- **Time blocking write-back:** Optional sync of planned tasks back to Google Calendar as events
- **Pomodoro timer:** Built-in focus sessions tied to task timer
- **Weekly review screen:** Summarize the week's completions, actual vs estimate accuracy, label distribution
- **Plugin system:** Allow custom integrations via a simple JSON config + webhook

---

## Development Phases

### Phase 1 — Core (MVP)
- [ ] Electron + React + SQLite scaffolding
- [ ] Task CRUD with all fields
- [ ] Backlog + Today columns, drag-to-plan
- [ ] Basic check-in / check-out flow
- [ ] Memory panel with pinned notes

### Phase 2 — Calendar
- [ ] Google OAuth setup in Settings
- [ ] Calendar event fetch + cache
- [ ] Timeline view alongside today's tasks

### Phase 3 — Polish
- [ ] Keyboard shortcuts throughout
- [ ] Real-time task timer
- [ ] Rollover logic on check-in
- [ ] Reflection history in memory panel
- [ ] Markdown export

### Phase 4 — Optional AI Layer
- [ ] Claude API integration for check-in summary and reflection insights
- [ ] Pattern detection across memory (e.g. recurring blockers)
