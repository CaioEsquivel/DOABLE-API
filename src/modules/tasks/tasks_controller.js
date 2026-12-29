import tasks_services from './tasks_services.js'
import TaskServices from './tasks_services.js'

class TasksController{

    async index(req,res){
        const userId = req.user.id
        const tasks = await TaskServices.findAll(userId)
        if(tasks.length === 0){
            return res.status(404).json({error:"Conteudo vazio"})
        }
        if(tasks === null){
            return res.status(404).json({error:"Tarefa não encontrada"})
        }
        return res.status(200).json(tasks)
    }
    async show(req,res){ 
        const userId = req.user.id
        const id = Number(req.params.id)
        const tasks = await TaskServices.findById({id,userId})
        if(tasks === null){
            return res.status(404).json({error:"Tarefa não encontrada"})
        }
        return res.status(200).json(tasks)
    }
    async create(req,res){
        const userId = req.user.id
        const {title,description,completed,priority,dueDate,project} = req.body
        if(!title ||typeof title !== "string"|| title.trim().length === 0 ){
            return res.status(400).json({error:"A tarefa deve ter um titulo válido"})
        }
        const tasks = await TaskServices.create({
            title,
            description,
            completed: Boolean(completed),
            priority: ["LOW","MEDIUM","HIGH"].includes(priority) ? priority : "MEDIUM",
            dueDate: /^\d{4}-\d{2}-\d{2}$/.test(dueDate || "") ? dueDate : null,
            project
        },userId)
        return res.status(201).json(tasks)
    }
    async update(req,res){
        const userId = req.user.id
        const id = Number(req.params.id)
        const {title,description,completed,priority,dueDate,project} = req.body
        if(title !== undefined && (typeof title !== "string" || title.trim().length === 0)){
            return res.status(400).json({error:"A tarefa deve ter um titulo válido"})
        }
        try {
            const tasks = await TaskServices.update(id,{title,description,completed,priority,dueDate,project},userId)
            if(tasks === null){
                return res.status(400).json({error:"Tarefa não encontrada"})
            }
            return res.status(202).json(tasks)
            
        } catch (error) {
            return res.status(500).json(error)
        }
        
    }
    async delete(req,res){
        const userId = req.user.id
        const id = Number(req.params.id)
        try {
            const tasks = await TaskServices.delete({id,userId})
            if(tasks === null){
                return res.status(404).json({error:"Tarefa não encontrada"})
            }
            return res.status(200).json(tasks)
        } catch (error) {
            return res.status(500).json(error)
        }
        
    }
}

export default new TasksController()