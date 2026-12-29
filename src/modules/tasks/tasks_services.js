import prisma from "../../database/prisma.js";
import tasks_controller from "./tasks_controller.js";

class TaskServices{
    async findAll(userId){
        return prisma.task.findMany({where:{userId} ,orderBy:{id:'desc'}})
    }
    async findById({id, userId}){
        return prisma.task.findUnique({where:{id, userId}})
    }
    async create({title,description,completed,priority,dueDate,project}, userId){
        return await prisma.task.create({data:{
            title,
            description,
            completed,
            priority,
            dueDate: /^\d{4}-\d{2}-\d{2}$/.test(dueDate || "") ? new Date(`${dueDate}T12:00:00.000Z`) : null,
            project,
            userId
        } })
    }
    async update(id,{title,description,completed,priority,dueDate,project},userId){
        try {
            return await prisma.task.update({where:{id, userId},data:{
                title,
                description,
                completed,
                priority,
                dueDate: dueDate === undefined ? undefined : /^\d{4}-\d{2}-\d{2}$/.test(dueDate || "") ? new Date(`${dueDate}T12:00:00.000Z`) : null,
                project
            }})
        } catch (error) {
            if(error.code === 'P2025') return null
            throw error
        }
    }
    async delete({id,userId}){
        try {
            return await prisma.task.delete({where:{id, userId}})
        } catch (error) {
            if(error.code === 'P2025') return null
            throw error
            
        }
    }
}
export default new TaskServices()