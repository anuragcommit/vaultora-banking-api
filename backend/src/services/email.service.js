import { accountOpeningOtpTemplate } from "../templates/accountOpeningOtp.template.js";
import { accountCreatedTemplate } from "../templates/accountCreated.template.js";
import 'dotenv/config';
import nodemailer from 'nodemailer';
import { welcomeTemplate } from "../templates/welcome.template.js"
import { loginAlertTemplate } from '../templates/loginAlert.template.js';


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


const sendLoginEmail = async (name, email, details) => {

    const subject = "Vaultora | Successful Login Notification";

    const text = `Hello ${name},

A successful login was detected on your Vaultora account.

Login Details:

Email: ${email}
Date: ${details.date}
Time: ${details.time} IST
Browser: ${details.browser}
Operating System: ${details.os}
Device: ${details.device}
IP Address: ${details.ip}

If you recognise this activity, no further action is required.

If you did not initiate this login, please change your password immediately.

Never share your password, OTP or transaction PIN with anyone.

Warm regards,
Team Vaultora`;

    const html = loginAlertTemplate(name, email, details);

    return sendEmail(email, subject, text, html);
};




export async function sendAccountOpeningEmail(email, accountType, otp) {
    const { subject, text, html } = accountOpeningOtpTemplate(accountType, otp);
    return sendEmail(email, subject, text, html);
}

export async function sendAccountCreatedEmail(email, account) {
    const { subject, text, html } = accountCreatedTemplate(account);
    return sendEmail(email, subject, text, html);
}

export { 
    sendRegistrationEmail,
    sendLoginEmail,
    sendEmail,
 };