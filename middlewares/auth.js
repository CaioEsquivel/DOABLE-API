import jwt from "jsonwebtoken"

const auth = (req,res,next)=>{
    const authHeader = req.get("Authorization")
    let token = req.cookies?.token

    if (!token && authHeader) {
        const [scheme, bearerToken, ...extra] = authHeader.trim().split(/\s+/)
        if (scheme !== "Bearer" || !bearerToken || extra.length > 0) {
            return res.status(401).json({ error: "Formato de token inválido" })
        }
        token = bearerToken
    }

    if (!token) return res.status(401).json({error:"Token não informado"})

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        const id = Number(decoded.sub)

        if(!Number.isSafeInteger(id) || id <= 0){
            return res.status(401).json({error:"Token inválido ou expirado"})
        }

        req.user = {id}
        return next()
        
    } catch (error) {
        return res.status(401).json({error:"Token inválido ou expirado"})
    }
}

export default auth