import express from 'express'
import cors from 'cors'
import TaskRoutes from './src/modules/tasks/tasks_routes.js'
import AuthRoutes from './src/modules/auth/auth_routes.js'
const app = express()

app.use(cors())
app.use(express.json())
app.use('/tasks',TaskRoutes)
app.use('/auth',AuthRoutes)

export default app