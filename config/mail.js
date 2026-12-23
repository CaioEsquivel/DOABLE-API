import {Resend} from "resend"

const mailClient = {
    async sendMail({from, to, subject, html, text}){
        const apiKey = process.env.RESEND_API_KEY
        const sender = process.env.RESEND_FROM_EMAIL || from

        if(!apiKey) throw new Error("RESEND_API_KEY_REQUIRED")
        if(!sender) throw new Error("RESEND_FROM_EMAIL_REQUIRED")

        const resend = new Resend(apiKey)
        const {data, error} = await resend.emails.send({
            from:sender,
            to:Array.isArray(to) ? to : [to],
            subject,
            html,
            text
        })

        if(error){
            throw new Error(`RESEND_API_ERROR: ${error.message}`)
        }
        if(!data){
            throw new Error("RESEND_EMPTY_RESPONSE")
        }

        return data
    }
}

export default mailClient
