'use strict'

const { DatabaseSync } = require('node:sqlite')
const path = require('path')
const os = require('os')
const fs = require('fs')

const FOCAL_DIR = path.join(os.homedir(), '.focal')
const DB_PATH = path.join(FOCAL_DIR, 'app.db')

// Ensure ~/.focal directory exists
if (!fs.existsSync(FOCAL_DIR)) {
  fs.mkdirSync(FOCAL_DIR, { recursive: true })
}

const db = new DatabaseSync(DB_PATH)

// Enable WAL mode for better performance
db.exec('PRAGMA journal_mode = WAL')
db.exec('PRAGMA foreign_keys = ON')

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'backlog',
    deadline TEXT,
    time_estimate INTEGER,
    time_actual INTEGER,
    notes TEXT,
    label TEXT,
    planned_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS daily_logs (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL UNIQUE,
    intention TEXT,
    checked_in_at TEXT,
    checked_out_at TEXT,
    reflection_well TEXT,
    reflection_blocked TEXT,
    reflection_carry TEXT,
    mood_rating INTEGER
  );

  CREATE TABLE IF NOT EXISTS memories (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    content TEXT NOT NULL,
    date TEXT,
    pinned INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS labels (
    name TEXT PRIMARY KEY,
    color TEXT,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
  CREATE INDEX IF NOT EXISTS idx_tasks_planned_date ON tasks(planned_date);
  CREATE INDEX IF NOT EXISTS idx_memories_pinned ON memories(pinned);
  CREATE INDEX IF NOT EXISTS idx_memories_type ON memories(type);
`)

module.exports = db
