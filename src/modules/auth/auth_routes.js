import {Router} from "express"
import auth_controller from "./auth_controller.js"
import auth_middleware from "../../../middlewares/auth.js"

const router = Router()

router.post('/login',auth_controller.login)
router.post('/register',auth_controller.register)
router.post('/forgot-password',auth_controller.passwordForgot)
router.post('/reset-password',auth_controller.passwordReset)
router.delete('/delete-account',auth_middleware,auth_controller.deleteAccount)


export default router
 