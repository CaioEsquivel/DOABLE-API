const RESEND_EMAILS_URL = "https://api.resend.com/emails"

const mailClient = {
    async sendMail({from, to, subject, html, text}){
        const apiKey = process.env.RESEND_API_KEY
        const sender = process.env.RESEND_FROM_EMAIL || from

        if(!apiKey) throw new Error("RESEND_API_KEY_REQUIRED")
        if(!sender) throw new Error("RESEND_FROM_EMAIL_REQUIRED")

        const response = await fetch(RESEND_EMAILS_URL, {
            method:"POST",
            headers:{
                "Authorization":`Bearer ${apiKey}`,
                "Content-Type":"application/json"
            },
            body:JSON.stringify({from:sender,to,subject,html,text}),
            signal:AbortSignal.timeout(15_000)
        })
        const result = await response.json()

        if(!response.ok){
            const reason = typeof result.message === "string"
                ? result.message
                : response.statusText
            throw new Error(`RESEND_API_ERROR_${response.status}: ${reason}`)
        }

        return result
    }
}

export default mailClient
