import { Router } from "express";
import TasksControler from "./tasks_controller.js";
import auth from "../../../middlewares/auth.js";
const router = Router()

router.use(auth)
router.get("/",TasksControler.index)
router.get("/:id",TasksControler.show)
router.post("/",TasksControler.create)
router.put("/:id",TasksControler.update)
router.delete("/:id",TasksControler.delete)

export default router