import 'dotenv/config';
import nodemailer from 'nodemailer';
import { welcomeTemplate } from "../templates/welcome.template.js"


const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});


const sendEmail = async (to, subject, text, html) => {
    
    const info = await transporter.sendMail({
        from: `"Vaultora" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        text,
        html,
    });

    return info;
};

const sendRegistrationEmail = async (name, email) => {
    const subject = "Welcome to Vaultora | Registration Successful";

    const text = `Hello ${name},

Welcome to Vaultora!

Your registration has been completed successfully.

Never share your password, OTP or transaction PIN with anyone.

Warm regards,
Team Vaultora

Educational banking simulation. No real funds are involved.`;

    const html = welcomeTemplate(name, email);

    return sendEmail(email, subject, text, html);
};




export { sendRegistrationEmail };