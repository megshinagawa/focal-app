# Focal — MVP Guide

A local-first daily planner. Runs entirely on your machine — no cloud, no accounts.

---

## Prerequisites

- Node.js (installed via Homebrew at `/opt/homebrew/bin/`)
- If `node` / `npm` is not found, add Homebrew to your PATH first:

```bash
export PATH="/opt/homebrew/bin:$PATH"
```

To make it permanent:
```bash
echo 'export PATH="/opt/homebrew/bin:$PATH"' >> ~/.zshrc
```

---

## How to Run

```bash
cd /Users/zenkigenuser/zenkigen_dev/projects/focal
npm run dev
```

This starts both processes concurrently:
- **Frontend** → http://localhost:3000
- **Backend API** → http://localhost:3001

To run them separately:
```bash
# Terminal 1 — API server
npm run server

# Terminal 2 — Vite dev server
npm run client
```

---

## Folder Structure

```
focal/
├── server/                     # Express API (CommonJS, run directly with node)
│   ├── index.cjs               # Entry point — Express app, port 3001
│   ├── db.cjs                  # SQLite setup, schema creation (~/.focal/app.db)
│   └── routes/
│       ├── tasks.cjs           # Task CRUD
│       ├── dailyLog.cjs        # Check-in / check-out, rollover logic
│       ├── memories.cjs        # Pinned notes + reflection exports
│       └── labels.cjs          # Label management
│
├── src/                        # React + TypeScript frontend (Vite)
│   ├── main.tsx                # App entry point
│   ├── App.tsx                 # Root component, DnD context, keyboard shortcuts
│   ├── index.css               # Tailwind base styles
│   ├── types/
│   │   └── index.ts            # Shared TypeScript types (Task, DailyLog, Memory, Label)
│   ├── store/
│   │   ├── taskStore.ts        # Zustand store for tasks
│   │   ├── dailyLogStore.ts    # Zustand store for daily log / check-in state
│   │   └── memoryStore.ts      # Zustand store for memories + labels
│   └── components/
│       ├── Header.tsx          # Date display, Check In / Check Out buttons
│       ├── BacklogColumn.tsx   # Left column — unscheduled tasks, droppable
│       ├── TodayColumn.tsx     # Middle column — today's tasks, droppable
│       ├── CalendarColumn.tsx  # Right column — time grid (Phase 2 placeholder)
│       ├── TaskCard.tsx        # Draggable task card with inline editing
│       ├── CheckInModal.tsx    # Morning check-in flow
│       ├── CheckOutModal.tsx   # End-of-day reflection flow
│       ├── MemoryPanel.tsx     # Sliding memory sidebar
│       └── QuickAddInput.tsx   # Reusable quick-add input field
│
├── tests/
│   └── api.test.cjs            # Basic API smoke tests
│
├── index.html                  # Vite HTML entry
├── vite.config.ts              # Vite config — proxies /api to port 3001
├── tailwind.config.js
├── tsconfig.json
├── tsconfig.node.json
├── tsconfig.server.json
└── package.json
```

---

## Data Storage

All data is stored locally at:

```
~/.focal/
  app.db        ← SQLite database (tasks, logs, memories, labels, calendar cache)
  config.json   ← User preferences, Google OAuth tokens (Phase 2)
```

### Database Tables

| Table | Purpose |
|---|---|
| `tasks` | All tasks across all days |
| `daily_logs` | One record per day — intention, check-in/out times, reflections, mood |
| `memories` | Pinned notes and exported reflections |
| `labels` | All labels ever used (for autocomplete) |
| `calendar_cache` | Cached Google Calendar events (Phase 2) |

---

## Capabilities (Phase 1 MVP)

### Task Management
- Create tasks via quick-add input or keyboard shortcut `N`
- All fields: title, status, deadline, time estimate, time actual, notes, label, planned date
- Inline editing directly on the task card
- Status cycle: `backlog` → `planned` → `in_progress` → `done`
- Delete tasks

### Drag-to-Plan
- Drag tasks from the **Backlog** column into **Today** to schedule them
- Dropping onto Today sets `planned_date = today` and `status = planned`
- Drag back to Backlog to unschedule

### Check-In Flow
- Triggers automatically on first open of the day
- Also accessible via the **Check In** button in the header
- Steps:
  1. Review yesterday's incomplete tasks — roll over, skip, or cancel each
  2. Set today's intention (optional free-text)

### Check-Out Flow
- Triggered manually via the **Check Out** button
- Steps:
  1. Day summary — tasks completed vs planned
  2. Reflection prompts: what went well, what got in the way, what carries over
  3. Mood/energy rating (1–5)
- Reflection is saved to the memory store

### Memory Panel
- Toggle with keyboard shortcut `M`
- Shows pinned notes (create, delete)
- Shows yesterday's reflection
- Shows past reflections

### Keyboard Shortcuts

| Key | Action |
|---|---|
| `N` | Open quick-add for a new task |
| `M` | Toggle memory panel |
| `Esc` | Close any open modal or panel |

---

## API Endpoints

All routes are prefixed with `/api`.

| Method | Route | Description |
|---|---|---|
| GET | `/tasks` | List tasks (filter: `status`, `planned_date`, `label`) |
| POST | `/tasks` | Create task |
| PATCH | `/tasks/:id` | Update task fields |
| DELETE | `/tasks/:id` | Delete task |
| GET | `/daily-log/:date` | Get log for a date (ISO format: `YYYY-MM-DD`) |
| POST | `/daily-log/:date/checkin` | Save check-in (intention + rollover decisions) |
| POST | `/daily-log/:date/checkout` | Save check-out (reflections + mood) |
| GET | `/memories` | List memories (filter: `type`, `pinned`) |
| POST | `/memories` | Create pinned note |
| PATCH | `/memories/:id` | Update memory |
| DELETE | `/memories/:id` | Delete memory |
| GET | `/labels` | List all labels |
| GET | `/health` | Health check |

---

## Tech Stack

| Layer | Choice |
|---|---|
| Frontend | React 18 + TypeScript |
| Styling | Tailwind CSS |
| State | Zustand |
| Drag & Drop | @dnd-kit |
| Build | Vite |
| Backend | Express (CommonJS) |
| Database | SQLite via Node 24 built-in `node:sqlite` |
| Runtime | Node.js (Homebrew) |

> `node:sqlite` (Node 24 built-in) is used instead of `better-sqlite3` to avoid native C++ compilation. The API is identical.

---

## What's Not Yet Built (Phase 2+)

- Google Calendar integration (OAuth, event fetch, timeline view)
- Real-time task timer (start/stop tracking)
- Rollover: auto-prompt for yesterday's incomplete tasks on check-in
- Markdown export of memory / reflections
- Keyboard shortcuts throughout (labels, deadlines, navigation)
- Configurable end-of-day reminder notification
