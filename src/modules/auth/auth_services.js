import prisma from "../../database/prisma.js";
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import jwt from 'jsonwebtoken'
import transporter from "../../../config/mail.js"; 

class AuthServices{
    async register({name,email,password}){
        const passwordHash = await bcrypt.hash(password,10)

        const user = await prisma.user.create({
            data:{name,email,password: passwordHash},
            select:{id:true, name:true,email:true,emailVerified:true}
        })

        await this.sendVerificationEmail(user)

        return {
            id:user.id,
            name:user.name,
            email:user.email,
            emailVerified:user.emailVerified
        }
    }

    async login({email,password, keepConnected}){
        const user = await prisma.user.findUnique({where:{email}});
        if (!user) return null
        const passwordMatch = await bcrypt.compare(password,user.password)
        if(!passwordMatch) return null
        if(!user.emailVerified) throw new Error("EMAIL_NOT_VERIFIED")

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

    async sendVerificationEmail(user){
        const token = crypto.randomBytes(32).toString("hex")
        const tokenHash = crypto.createHash("sha256").update(token).digest("hex")
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)
        const frontendUrl = process.env.FRONTEND_URL || (
            process.env.NODE_ENV === "production" ? null : "http://localhost:5173"
        )
        if(!frontendUrl) throw new Error("FRONTEND_URL_REQUIRED")

        const verificationUrl = new URL("/auth/verify-email", frontendUrl)
        verificationUrl.searchParams.set("token", token)

        await prisma.$transaction(async (tx) => {
            await tx.emailVerificationToken.deleteMany({where:{userId:user.id}})
            await tx.emailVerificationToken.create({
                data:{tokenHash,userId:user.id,expiresAt}
            })
        })

        try {
            await transporter.sendMail({
                from: process.env.RESEND_FROM_EMAIL,
                to: user.email,
                subject: "Confirme seu email",
                html: `
                    <h2>Confirmação de email</h2>
                    <p>Confirme seu email para ativar sua conta no DOABLE.</p>
                    <a href="${verificationUrl.toString()}">Confirmar email</a>
                    <p>Esse link expira em 24 horas.</p>
                `
            })
        } catch (error) {
            console.error("Erro ao enviar email de verificação:", error)
            if(
                error.message === "RESEND_API_KEY_REQUIRED" ||
                error.message === "RESEND_FROM_EMAIL_REQUIRED"
            ){
                throw error
            }
            throw new Error("VERIFICATION_EMAIL_SEND_FAILED")
        }
    }

    async resendVerificationEmail(email){
        const user = await prisma.user.findUnique({
            where:{email},
            select:{id:true,email:true,emailVerified:true}
        })
        if(!user || user.emailVerified) return

        const recentToken = await prisma.emailVerificationToken.findFirst({
            where:{userId:user.id},
            orderBy:{createdAt:"desc"},
            select:{createdAt:true}
        })
        if(recentToken && Date.now() - recentToken.createdAt.getTime() < 60_000) return

        await this.sendVerificationEmail(user)
    }

    async verifyEmail(token){
        const tokenHash = crypto.createHash("sha256").update(token).digest("hex")
        const verificationToken = await prisma.emailVerificationToken.findUnique({
            where:{tokenHash},
            include:{user:{select:{id:true,emailVerified:true}}}
        })

        if(!verificationToken) throw new Error("TOKEN_NOT_FOUND")
        if(verificationToken.user.emailVerified) return true

        const now = new Date()
        if(verificationToken.expiresAt <= now) throw new Error("TOKEN_EXPIRED")
        if(verificationToken.usedAt) throw new Error("TOKEN_ALREADY_USED")

        return prisma.$transaction(async (tx) => {
            const claimedToken = await tx.emailVerificationToken.updateMany({
                where:{
                    id:verificationToken.id,
                    usedAt:null,
                    expiresAt:{gt:now}
                },
                data:{usedAt:now}
            })

            if(claimedToken.count === 0){
                const currentToken = await tx.emailVerificationToken.findUnique({
                    where:{id:verificationToken.id},
                    include:{user:{select:{emailVerified:true}}}
                })
                if(currentToken?.user.emailVerified) return true
                if(!currentToken || currentToken.expiresAt <= now){
                    throw new Error("TOKEN_EXPIRED")
                }
                throw new Error("TOKEN_ALREADY_USED")
            }

            await tx.user.update({
                where:{id:verificationToken.user.id},
                data:{emailVerified:true}
            })

            return true
        })
    }

    async passwordForgot(userId, user){
        const token = crypto.randomBytes(32).toString("hex")
        const tokenHash = crypto.createHash("sha256").update(token).digest("hex")

        const resetLink = `http://localhost:3000/auth/reset-password?token=${token}`

        const expiresAt = new Date(Date.now() + 15 * 60 * 1000)
        const tokenRegistered = await prisma.passwordResetToken.create({data:{tokenHash,userId,expiresAt }})

        if(!tokenRegistered) return null;


        await transporter.sendMail({
            from: process.env.RESEND_FROM_EMAIL,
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