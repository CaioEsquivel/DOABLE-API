import auth_services from './auth_services.js'
import AuthServices from './auth_services.js'
import prisma from '../../database/prisma.js'

const cookieOptions = (keepConnected = false) => {
    const sameSite = process.env.COOKIE_SAME_SITE?.toLowerCase() ||
        (process.env.NODE_ENV === "production" ? "none" : "lax")

    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production" || sameSite === "none",
        sameSite,
        path: "/",
        ...(keepConnected ? {maxAge: 30 * 24 * 60 * 60 * 1000} : {})
    }
}

class AuthController{

    async register(req,res){
        const {name,email,password} = req.body
        try {
            if(!name || !email || !password){
                return res.status(400).json({error:"Formato inválido"})
            }
            
            const user = await AuthServices.register(req.body)
            return res.status(201).json({
                ...user,
                message:"Cadastro criado. Verifique seu email para ativar a conta."
            })
            
        } catch (error) { 
            if(error.code === "P2002"){
                return res.status(409).json({error:"Email já cadastrado"})
                
            }

            if(error.message === "FRONTEND_URL_REQUIRED"){
                return res.status(500).json({error:"FRONTEND_URL deve estar configurado"})
            }

            if(error.message === "RESEND_API_KEY_REQUIRED"){
                return res.status(500).json({error:"RESEND_API_KEY deve estar configurada"})
            }

            if(error.message === "RESEND_FROM_EMAIL_REQUIRED"){
                return res.status(500).json({error:"RESEND_FROM_EMAIL deve estar configurado"})
            }

            if(error.message === "VERIFICATION_EMAIL_SEND_FAILED"){
                return res.status(503).json({
                    error:"Conta criada, mas não foi possível enviar o email de verificação. Tente reenviar."
                })
            }
            
            console.error("Erro ao registrar usuário:", error)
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
            res.cookie("token",result.token, cookieOptions(keepConnected))
            return res.status(200).json(result.user)

            
        } catch (error) {
            if(error.message === "EMAIL_NOT_VERIFIED"){
                return res.status(403).json({
                    error:"Confirme seu email antes de entrar",
                    code:"EMAIL_NOT_VERIFIED"
                })
            }

            return res.status(500).json({
                error: "Erro interno"
            })
        }
        
    }

    async me(req,res){
        try {
            const user = await prisma.user.findUnique({
                where:{id:req.user.id},
                select:{id:true,name:true,email:true}
            })
            if(!user){
                res.clearCookie("token", cookieOptions())
                return res.status(401).json({error:"Sessão inválida"})
            }
            return res.status(200).json(user)
        } catch (error) {
            console.error("Erro ao recuperar sessão:", error)
            return res.status(500).json({error:"Erro interno"})
        }
    }

    logout(req,res){
        res.clearCookie("token", cookieOptions())
        return res.status(204).end()
    }

    async verifyEmail(req,res){
        const {token} = req.query
        if(typeof token !== "string" || !token){
            return res.status(400).json({error:"Token obrigatório"})
        }

        try {
            await AuthServices.verifyEmail(token)
            return res.status(200).json({message:"Email verificado com sucesso"})
        } catch (error) {
            if(error.message === "TOKEN_NOT_FOUND"){
                return res.status(404).json({error:"Link de verificação inválido"})
            }
            if(error.message === "TOKEN_EXPIRED"){
                return res.status(400).json({error:"Link de verificação expirado"})
            }
            if(error.message === "TOKEN_ALREADY_USED"){
                return res.status(400).json({error:"Link de verificação já utilizado"})
            }

            console.error("Erro ao verificar email:", error)
            return res.status(500).json({error:"Erro interno"})
        }
    }

    async resendVerification(req,res){
        const {email} = req.body
        if(typeof email !== "string" || !email){
            return res.status(400).json({error:"Email obrigatório"})
        }

        try {
            await AuthServices.resendVerificationEmail(email)
            return res.status(202).json({
                message:"Um novo email foi enviado."
            })
        } catch (error) {
            if(error.message === "FRONTEND_URL_REQUIRED"){
                return res.status(500).json({error:"FRONTEND_URL deve estar configurado"})
            }
            if(error.message === "RESEND_API_KEY_REQUIRED"){
                return res.status(500).json({error:"RESEND_API_KEY deve estar configurada"})
            }
            if(error.message === "RESEND_FROM_EMAIL_REQUIRED"){
                return res.status(500).json({error:"RESEND_FROM_EMAIL deve estar configurado"})
            }
            if(error.message === "VERIFICATION_EMAIL_SEND_FAILED"){
                return res.status(503).json({error:"Não foi possível enviar o email de verificação"})
            }

            console.error("Erro ao reenviar confirmação de email:", error)
            return res.status(500).json({error:"Erro interno"})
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

    async updateMe(req,res){
        const {name,email} = req.body
        if(typeof name !== "string" || typeof email !== "string" || !name.trim() || !email.trim()){
            return res.status(400).json({error:"Nome e email são obrigatórios"})
        }

        try {
            const user = await prisma.user.update({
                where:{id:req.user.id},
                data:{name:name.trim(),email:email.trim()},
                select:{id:true,name:true,email:true}
            })
            return res.status(200).json(user)
        } catch (error) {
            if(error.code === "P2002") return res.status(409).json({error:"Email já cadastrado"})
            console.error("Erro ao atualizar perfil:", error)
            return res.status(500).json({error:"Erro interno"})
        }
    }
}

export default new AuthController