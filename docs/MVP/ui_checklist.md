# Focal — UI Test Walkthrough

Test every UI element in the MVP. Run `npm run dev` first and open **http://localhost:3000**.

---

## Setup

```bash
cd /Users/zenkigenuser/zenkigen_dev/projects/focal
npm run dev
```

Open http://localhost:3000 in your browser.

---

## 1. Layout — Three-Column View

**What to check:**
- [x] Page loads without errors
- [x] Three columns are visible: **Backlog** (left), **Today** (middle), **Calendar** (right)
- [x] Header is visible at the top with today's date
- [x] **Check In** and **Check Out** buttons are visible in the header

---

## 2. Check-In Flow

> Tip: If you've already checked in today, open DevTools → Application → clear `~/.focal/app.db` or use a fresh day. Alternatively, click **Check In** in the header to re-open it manually.

**Step-by-step:**

1. Click the **Check In** button in the header (or wait for auto-trigger on first load)
2. The Check-In modal should open

**What to check in the modal:**
- [x] Modal overlay appears and blocks the background
- [ ] Yesterday's incomplete tasks are listed (if any) — each with **Roll Over**, **Skip**, and **Cancel** buttons
- [ ] Clicking **Roll Over** moves the task to today and removes it from the list
- [ ] Clicking **Skip** dismisses the task from the list without changing it
- [ ] Clicking **Cancel** marks the task as cancelled and removes it from the list
- [x] A text field is shown for **Today's Intention** (optional free-text)
  - `What's the most important thing to finish today?` should be "Today's Intention"
- [x] Typing in the intention field works
- [x] Clicking the confirm/submit button closes the modal and saves the intention
- [x] After closing, the header no longer shows the Check In prompt state

---

## 3. Check-Out Flow

1. Click the **Check Out** button in the header

**What to check in the modal:**
- [x] Modal opens showing a **day summary** (tasks completed vs. planned counts)
- [x] Three reflection text fields are visible:
  - What went well?
  - What got in the way?
  - What carries over?
- [x] Typing in each field works
- [x] A **mood/energy rating** (1–5) selector is visible
- [x] Clicking each rating value selects it (visual highlight on selected value)
- [x] Submitting saves the reflection — modal closes
- [ ] After checkout, open the Memory Panel (`M` key) and confirm the reflection appears under **Past Reflections**
  - Today's reflection does not show up in the Memory Panel

---

## 4. Quick-Add Task — Keyboard Shortcut

1. Click somewhere on the page (not in an input)
2. Press `N`

**What to check:**
- [x] A quick-add input field appears (in the Backlog or Today column)
  - Adds to Backlog, today should be a differnt shortcut
- [x] Typing a task title works
- [x] Pressing `Enter` creates the task and the input closes
- [x] The new task card appears in the appropriate column
- [x] Pressing `Esc` without typing cancels the input without creating a task

---

## 5. Quick-Add Task — Click to Add

1. Look for the **+** button or quick-add input at the bottom of the **Backlog** column
2. Click it

**What to check:**
- [x] Input field activates
- [x] Typing a task title and pressing `Enter` creates a task card in Backlog
- [x] Repeat for the **Today** column quick-add input

---

## 6. Task Card — Inline Editing

1. Create a task (use `N` or the quick-add input)
2. Click on the task card

**What to check — expand/open the task card:**
- [x] Clicking the card opens an inline editing view (or expands fields)
  - clicking the down arrow opens it but I want the card to be clickable
- [x] **Title** field is editable — click and type to rename
- [x] **Notes** field is editable
- [x] **Label** field is editable — type a label name; it should show autocomplete suggestions from existing labels
- [x] **Deadline** date picker is available and selectable
- [x] **Time estimate** field is editable (numeric input)
- [ ] **Time actual** field is editable (numeric input)
  - No editable field
- [ ] Changes save automatically or on enter
  - No, I need to click save (except the title which is saved on enter)
- [ ] Pressing `Esc` closes the editing view
  - No, `Esc` doesn't do anythin

---

## 7. Task Status Cycling

**On a task card:**
- [x] There is a status indicator (icon, badge, or button)
- [x] Clicking it cycles through: `backlog` → `planned` → `in_progress` → `done`
  - status cycle is good but no color is better.
- [x] The visual appearance of the card changes with each status (color, strikethrough, icon)
- [x] `done` tasks appear visually distinct (e.g., greyed out or struck through)
  - great the way that it is!

---

## 8. Delete a Task

1. Hover over or open a task card

**What to check:**
- [x] A delete button (trash icon or ✕) is visible
- [ ] Clicking it removes the task card from the column immediately
  - There is a confirmation - which is great! Please don't change this. 
- [x] The task does not reappear on refresh

---

## 9. Drag-to-Plan — Backlog → Today

1. Ensure there is at least one task in the **Backlog** column
2. Click and hold on a task card in Backlog
3. Drag it to the **Today** column and release

**What to check:**
- [x] Visual drag feedback appears while dragging (card lifts or shows a ghost)
- [x] The Today column highlights as a valid drop target when hovering over it
- [x] Dropping the card moves it to Today
- [x] The task's status updates to `planned`
- [x] The card is no longer visible in Backlog

- I want the drag area of today to be bigger
- From the second task on, there is no highlight for valid drop target

---

## 10. Drag-to-Unplan — Today → Backlog

1. Click and hold a task in the **Today** column
2. Drag it back to the **Backlog** column

**What to check:**
- [ ] Card moves back to Backlog
- [ ] Task's `planned_date` is cleared (it should no longer appear in Today on refresh)
- [ ] Status reverts appropriately (back to `backlog`)

- This functionality doesn't exist yet it seems. Tasks cannot be dragged back to backlog.

---

## 11. Memory Panel

1. Press `M` anywhere on the page (not while typing in an input)

**What to check:**
- [x] A sidebar panel slides in from the right (or left)
  - right side
- [x] The panel shows sections:
  - **Pinned Notes** — with a way to add a new note
  - **Yesterday's Reflection** — shows last checkout reflection (if one exists)
  - **Past Reflections** — list of older reflections

**Create a pinned note:**
- [x] Click the add button in the Pinned Notes section
- [x] Type a note and confirm
- [x] The note appears in the list
- [x] A delete button is visible on the note — clicking it removes it

- The unpinned note is not accessible right now, please add functionality to make it visible afterwards.

**Close the panel:**
- [x] Press `M` again — panel slides closed
- [ ] Press `Esc` — panel closes
  - Panel does not close with `Esc` but we don't need this.

---

## 12. Keyboard Shortcuts Summary

Click on an empty area of the page first to ensure no input is focused, then test each shortcut:

| Key | Expected Result |
|-----|----------------|
| `N` | Quick-add input opens |
| `M` | Memory panel toggles open/closed |
| `Esc` | Closes any open modal or panel |

- [ ] `N` works
- [ ] `M` works
- [ ] `Esc` closes Check-In modal
- [ ] `Esc` closes Check-Out modal
- [ ] `Esc` closes Memory Panel
- [ ] `Esc` dismisses quick-add input

- Refer to my notes in other sections

---

## 13. Persistence — Refresh Test

After creating tasks and completing the check-in:

1. Refresh the page (`Cmd+R`)

**What to check:**
- [x] All tasks still appear in their correct columns
- [x] Status values are preserved
- [x] Labels are preserved
- [x] Today's intention (from check-in) is preserved
- [x] Pinned notes in the Memory Panel are still there
- [x] Check-in does **not** auto-trigger again (already done today)

---

## 14. Edge Cases

| Scenario | Steps | Expected |
|----------|-------|----------|
| Add task with empty title | Press `N`, then `Enter` immediately | No task created, or validation shown |
| Long task title | Add a task with 100+ characters | Card renders without breaking layout |
| Many tasks | Add 10+ tasks to Today column | Column scrolls, no overflow issues |
| Mood rating 1 and 5 | In Check-Out, click rating 1, then 5 | Both select correctly, only one highlighted at a time |

---

## Other Notes

- The task cards feel a bit too wide right now
- The side bars are a bit too tight right now - it would be nice for the default to be wider and have the functionality to resize the side bars
- How do I cancel a task?
  - Tasks get cancelled during the daily check in where I can select [rollover, skip, cancel]
