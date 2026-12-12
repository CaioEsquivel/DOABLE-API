import express from 'express'
import TaskRoutes from './src/modules/tasks/tasks_routes.js'
const app = express()

app.use(express.json())
app.use('/tasks',TaskRoutes)

export default app