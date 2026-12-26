import { emailLayout, escapeHtml } from "./loginAlert.template.js";
import { ACCOUNT_CONFIG } from "../config/account.config.js";

export function accountOpeningOtpTemplate(accountType, otp) {
    const minutes = ACCOUNT_CONFIG.OTP_EXPIRY / 60000;
    const subject = "Vaultora | Account Opening Verification";
    const text = "Your verification code for opening a " + accountType +
        " account is " + otp + ". Valid for " + minutes + " minutes. Never share this code.";
    const html = emailLayout(subject, "Verify your account opening request.", `
        <h2 style="margin:0 0 12px;text-align:center;font-size:25px;color:#0f172a;">
            Verify your account opening
        </h2>
        <p style="margin:0 0 24px;text-align:center;color:#475569;font-size:15px;line-height:24px;">
            Enter this code to open your Vaultora <strong>${escapeHtml(accountType)}</strong> account.
        </p>
        <div style="background:#f0fdf9;border:1px solid #a7f3d0;border-radius:12px;padding:24px 8px;text-align:center;">
            <p style="margin:0 0 12px;font-size:12px;letter-spacing:1.5px;font-weight:bold;color:#047857;">VERIFICATION CODE</p>
            <div dir="ltr" style="font-size:32px;letter-spacing:5px;font-weight:bold;color:#0f172a;">${escapeHtml(otp)}</div>
            <p style="margin:12px 0 0;color:#475569;font-size:14px;">Valid for <strong>${minutes} minutes</strong></p>
        </div>
        <p style="margin:22px 0 0;font-size:14px;color:#475569;line-height:22px;">
            If you didn’t request this account, ignore this email and do not share the code.
        </p>
    `);
    return { subject, text, html };
}
