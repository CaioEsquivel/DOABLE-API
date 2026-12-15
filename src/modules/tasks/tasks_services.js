import prisma from "../../database/prisma.js";
import tasks_controller from "./tasks_controller.js";

class TaskServices{
    async findAll(userId){
        return prisma.task.findMany({where:{userId} ,orderBy:{id:'desc'}})
    }
    async findById({id, userId}){
        return prisma.task.findUnique({where:{id, userId}})
    }
    async create({title,description,completed}, userId){
        return await prisma.task.create({data:{title,description,completed, userId} })
    }
    async update(id,{title,description,completed},userId){
        try {
            return await prisma.task.update({where:{id, userId},data:{title,description,completed}})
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