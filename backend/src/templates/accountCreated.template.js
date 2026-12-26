import { emailLayout, escapeHtml } from "./loginAlert.template.js";

export function accountCreatedTemplate(account) {
    const subject = "Vaultora | Account Created Successfully";
    const rows = [
        ["Account number", "VLT• •••• •••• " + account.accountNumber.slice(-4)],
        ["Account type", account.accountType],
        ["Nickname", account.nickname],
        ["Purpose", account.purpose.replaceAll("_", " ")],
        ["Currency", account.currency],
        ["Opening balance", account.balance.toLocaleString("en-IN", { style: "currency", currency: account.currency })],
        ["Status", account.status],
        ["Opened", new Date(account.createdAt).toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short"
        }) + " IST"]
    ];
    const text = [subject, ...rows.map(row => row.join(": ")),
        "Never share your OTP. Educational banking simulation. No real funds are involved."].join("\n");
    const details = rows.map(([label, value]) => `
        <tr>
            <td style="padding:12px 20px;font-size:14px;color:#64748b;">${label}</td>
            <td align="right" style="padding:12px 20px;font-size:14px;font-weight:600;color:#0f172a;overflow-wrap:anywhere;">${escapeHtml(value)}</td>
        </tr>
    `).join("");
    const html = emailLayout(subject, "Your new Vaultora account is ready.", `
        <h2 style="margin:0 0 12px;text-align:center;font-size:25px;color:#0f172a;">Account created successfully</h2>
        <p style="margin:0 0 24px;text-align:center;color:#475569;font-size:15px;line-height:24px;">
            Your new Vaultora account is ready. Review the details below.
        </p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
            style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
            ${details}
        </table>
    `);
    return { subject, text, html };
}
