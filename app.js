import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import TaskRoutes from './src/modules/tasks/tasks_routes.js'
import AuthRoutes from './src/modules/auth/auth_routes.js'
const app = express()

const configuredOrigins = [
	'http://localhost:5173',
	process.env.FRONTEND_URL,
	...(process.env.CORS_ORIGINS || '').split(',').map((origin) => origin.trim()),
].filter(Boolean)
const allowedOrigins = new Set(configuredOrigins.map((origin) => {
	try {
		return new URL(origin).origin
	} catch {
		return null
	}
}).filter(Boolean))

app.use(cors({
	origin(origin, callback) {
		if (!origin || allowedOrigins.has(origin)) return callback(null, true)
		return callback(new Error('Origem não permitida pelo CORS'))
	},
	credentials: true,
}))
app.use(express.json())
app.use(cookieParser())
app.use('/tasks',TaskRoutes)
app.use('/auth',AuthRoutes)

export default app