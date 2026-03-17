import express from 'express'
import cors from 'cors'
import tasksRouter from './routes/tasks'
import dailyLogRouter from './routes/dailyLog'
import memoriesRouter from './routes/memories'
import labelsRouter from './routes/labels'

const app = express()
const PORT = 3001

app.use(cors({ origin: 'http://localhost:3000' }))
app.use(express.json())

// Routes
app.use('/api/tasks', tasksRouter)
app.use('/api/daily-log', dailyLogRouter)
app.use('/api/memories', memoriesRouter)
app.use('/api/labels', labelsRouter)

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.listen(PORT, () => {
  console.log(`Focal API server running on http://localhost:${PORT}`)
})
