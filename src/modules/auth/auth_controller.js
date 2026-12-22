import auth_services from './auth_services.js'
import AuthServices from './auth_services.js'
import prisma from '../../database/prisma.js'

class AuthController{

    async register(req,res){
        const {name,email,password} = req.body
        try {
            if(!name || !email || !password){
                return res.status(404).json({error:"Formato inválido"})
            }
            
            const user = await AuthServices.register(req.body)
            return res.status(201).json(user)
            
        } catch (error) { 
            if(error.code === "P2002"){
                return res.status(409).json({error:"Email já cadastrado"})
                
            }
            
            return res.status(500).json({error:"Erro interno"})
            
        }
    }
    async login(req,res){ 
        const {email,password, keepConnected} = req.body
        try { 
            if(!email || !password){
                return res.status(400).json({error:"Formato inválido"})
            }

            const result = await AuthServices.login(req.body)
            if(result === null){
                return res.status(401).json({error:"Senha ou email incorreto"})
            }
            return res.status(200).json(result)

            
        } catch (error) {
            return res.status(500).json({
                error: "Erro interno"
            })
        }
        
    }

    async passwordForgot(req,res){
        const { email } = req.body

        try {
            if (!email) {
                return res.status(400).json({error:"Email obrigatório"})
            }

            const user = await prisma.user.findUnique({where:{email}})
            if(!user){
                return res.status(404).json({error:"Usuário não encontrado"})
            }

            const result = await auth_services.passwordForgot(user.id, user)
    
            if(!result){
                return res.status(404).json({error:"Token não registrado"})
            }
    
            return res.status(202).json(result)
            
        } catch (error) {
            console.error("Erro ao solicitar recuperação de senha:", error)
            return res.status(500).json({error:"Erro interno"})
            
        }
        
        
    }
    
    async passwordReset(req,res){
        const {token}= req.query
        const {password} = req.body

        if (!token || !password) {
            return res.status(400).json({
                error: "Token e senha são obrigatórios"
            })
        }

        try {
            await auth_services.passwordReset(token,password)

            return res.status(200).json({message: "Senha alterada com sucesso"})

        } catch (error) {
            
            if (error.message === "TOKEN_NOT_FOUND") {
                return res.status(404).json({ error: "Token não encontrado" })
            }

            if (error.message === "TOKEN_EXPIRED") {
                return res.status(400).json({ error: "Token expirado" })
            }

            if (error.message === "TOKEN_ALREADY_USED") {
                return res.status(400).json({ error: "Token já utilizado" })
            }

            return res.status(500).json({ error: "Erro interno do servidor" })
            
        }

        

    }

    async deleteAccount(req,res){
       const {id} = req.user 
       const {password} = req.body
       const user = await auth_services.deleteAccount(password,id)
       if(!user){
        return res.status(202).json({error:"Usuário não encontrado"})
       }
       return res.status(200).json(user)
    }

}

export default new AuthController