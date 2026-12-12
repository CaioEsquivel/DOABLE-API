import { Router } from "express";
import TasksControler from "./tasks_controller.js";
const router = Router()

router.get("/",TasksControler.index)
router.get("/:id",TasksControler.show)
router.post("/",TasksControler.create)
router.put("/:id",TasksControler.update)
router.delete("/:id",TasksControler.delete)

export default router