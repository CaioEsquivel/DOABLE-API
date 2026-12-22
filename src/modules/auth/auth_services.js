import prisma from "../../database/prisma.js";
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import jwt from 'jsonwebtoken'
import transporter from "../../../config/mail.js"; 

class AuthServices{
    async register({name,email,password}){
        const passwordHash = await bcrypt.hash(password,10)

        return prisma.user.create({
            data:{name,email,password: passwordHash},
            select:{id:true, name:true,email:true}
        })
    }

    async login({email,password, keepConnected}){
        const user = await prisma.user.findUnique({where:{email}});
        if (!user) return null
        const passwordMatch = await bcrypt.compare(password,user.password)
        if(!passwordMatch) return null

        const token = jwt.sign(
            {sub:String(user.id)},
            process.env.JWT_SECRET,
            {expiresIn: keepConnected ? "30d" : "1d"}
        )

        return {
            token,
            user: {
                id:user.id,
                name:user.name,
                email:user.email
            }
        }
    }

    async passwordForgot(userId, user){
        const token = crypto.randomBytes(32).toString("hex")
        const tokenHash = crypto.createHash("sha256").update(token).digest("hex")

        const resetLink = `http://localhost:3000/auth/reset-password?token=${token}`

        const expiresAt = new Date(Date.now() + 15 * 60 * 1000)
        const tokenRegistered = await prisma.passwordResetToken.create({data:{tokenHash,userId,expiresAt }})

        if(!tokenRegistered) return null;


        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: user.email,
            subject: "Recuperação de senha",

            html: `
                <h2>Redefinição de senha</h2>

                <p>Você solicitou a recuperação da sua senha.</p>

                <a href="${resetLink}">
                    Redefinir senha
                </a>

                <p>Esse link expira em 15 minutos.</p>
            `
        })

        return {message: "Email enviado com sucesso!"}

    }

    async passwordReset(token, newPassword){
        const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex")
        
        const resetToken = await prisma.passwordResetToken.findUnique({where:{tokenHash}})

        if (!resetToken){ 
            throw new Error("TOKEN_NOT_FOUND")
        }
            
            if(resetToken.expiresAt < new Date()){
            throw new Error("TOKEN_EXPIRED")
        }
    
    
    if(resetToken.usedAt !== null){
            throw new Error("TOKEN_ALREADY_USED")
        }
            
        const passwordHash = await bcrypt.hash(newPassword,10)

        await prisma.$transaction([
            prisma.user.update({
                data:{password:passwordHash},
                where:{id: resetToken.userId}
            }),
            prisma.passwordResetToken.update({
                where:{id:resetToken.id},
                data:{usedAt: new Date()}
            })
        ])
        return true
    }

    async deleteAccount(password,id){
        const user = await prisma.user.findUnique({where:{id}})
        if(!user) return null

        const result = await bcrypt.compare(password, user.password)
        if(!result) return null

        return prisma.user.delete({where:{id}}) 


    }
}
export default new AuthServices()