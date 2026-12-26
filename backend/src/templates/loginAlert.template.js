const escapeHtml = (value) => {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
};

const loginAlertTemplate = (name, email, details) => {

    const safeName = escapeHtml(name);

    const loginDetails = [
        ["Email", email],
        ["Login Date", details.date],
        ["Login Time", `${details.time} IST`],
        ["Browser / Client", details.browser],
        ["Operating System", details.os],
        ["Device", details.device],
        ["IP Address", details.ip]
    ];

    return alertTemplate(safeName, loginDetails);
};

export const transactionTemplate = (name, rows, type) =>
    alertTemplate(escapeHtml(name), rows, type);

function alertTemplate(safeName, rows, type) {
    const summary = type ? "Your Vaultora account has been " + type.toLowerCase() + "ed." : "";
    const detailsRows = rows.map(([label, value]) => `
        <tr>
            <td style="
                padding:12px 20px;
                font-size:14px;
                color:#64748b;
            ">
                ${label}
            </td>

            <td align="right" style="
                padding:12px 20px;
                font-size:14px;
                font-weight:600;
                color:${label === "Amount" ? (type === "Debit" ? "#dc2626" : "#10B981") : "#0f172a"};
                overflow-wrap:anywhere;
            ">
                ${escapeHtml(value)}
            </td>
        </tr>
    `).join("");

    return emailLayout("Vaultora " + (type || "Login") + " Notification",
        summary || "A successful login was detected on your Vaultora account.", `
                                <div style="
                                    text-align:center;
                                    margin-bottom:24px;
                                ">

                                    <span style="
                                        display:inline-block;
                                        width:64px;
                                        height:64px;
                                        line-height:64px;
                                        border-radius:50%;
                                        background-color:#d1fae5;
                                        color:#059669;
                                        font-size:32px;
                                        font-weight:bold;
                                    ">
                                        &#10003;
                                    </span>

                                </div>

                                <h2 style="
                                    margin:0 0 12px;
                                    text-align:center;
                                    font-size:25px;
                                    color:#0f172a;
                                ">
                                    ${type || "Login"} Successful
                                </h2>

                                <p style="
                                    margin:0 0 30px;
                                    text-align:center;
                                    color:#64748b;
                                    font-size:15px;
                                    line-height:24px;
                                ">
                                    ${summary || "Your Vaultora account has been accessed."}
                                </p>

                                <p style="
                                    font-size:16px;
                                    color:#1e293b;
                                    line-height:26px;
                                ">
                                    Hello <strong>${safeName}</strong>,
                                </p>

                                <p style="
                                    font-size:15px;
                                    line-height:26px;
                                    color:#475569;
                                ">
                                    ${type ? "Please review the transaction details below." : "We detected a successful login to your Vaultora account. For your security, please review the login details below."}
                                </p>

                                <!-- Login Details -->

                                <table role="presentation" width="100%"
                                    cellpadding="0" cellspacing="0"
                                    style="
                                        margin-top:25px;
                                        background-color:#f8fafc;
                                        border:1px solid #e2e8f0;
                                        border-radius:12px;
                                    ">

                                    <tr>
                                        <td colspan="2" style="
                                            padding:20px;
                                            font-size:12px;
                                            font-weight:bold;
                                            letter-spacing:1.5px;
                                            color:#64748b;
                                        ">
                                            ${type ? "TRANSACTION" : "LOGIN"} DETAILS
                                        </td>
                                    </tr>

                                    ${detailsRows}

                                    <tr>
                                        <td style="
                                            padding:12px 20px 20px;
                                            font-size:14px;
                                            color:#64748b;
                                        ">
                                            ${type ? "Transaction" : "Login"} Status
                                        </td>

                                        <td align="right" style="
                                            padding:12px 20px 20px;
                                        ">
                                            <span style="
                                                background-color:#d1fae5;
                                                color:#047857;
                                                padding:6px 12px;
                                                font-size:12px;
                                                font-weight:bold;
                                                border-radius:20px;
                                            ">
                                                &#9679; ${type ? "COMPLETED" : "Successful"}
                                            </span>
                                        </td>
                                    </tr>

                                </table>

                                <!-- Recognised login -->

                                <p style="
                                    margin-top:26px;
                                    font-size:15px;
                                    line-height:25px;
                                    color:#475569;
                                ">
                                    <strong style="color:#0f172a;">
                                        Was this you?
                                    </strong>
                                    <br>
                                    If you recognise this activity,
                                    no further action is required.
                                </p>

                                <!-- Security Alert -->

                                <div style="
                                    margin-top:24px;
                                    padding:18px;
                                    background-color:#fef2f2;
                                    border-left:4px solid #ef4444;
                                    border-radius:6px;
                                ">

                                    <p style="
                                        margin:0 0 8px;
                                        font-size:14px;
                                        font-weight:bold;
                                        color:#991b1b;
                                    ">
                                        Don't recognise this ${type ? "transaction" : "login"}?
                                    </p>

                                    <p style="
                                        margin:0;
                                        font-size:13px;
                                        color:#991b1b;
                                        line-height:22px;
                                    ">
                                        If you did not initiate this ${type ? "transaction" : "login"},
                                        change your password immediately
                                        and review your account activity.
                                    </p>

                                </div>

    `);
}

export function verificationTemplate(otp, reset = false) {
    return emailLayout("Vaultora | Verify your email", "Your verification code expires in 5 minutes.", `
        <h2 style="margin:0 0 12px;text-align:center;font-size:25px;color:#0f172a;">
            Verify your email
        </h2>
        <p style="margin:0 0 24px;text-align:center;color:#475569;font-size:15px;line-height:24px;">
            ${reset ? "Enter this code on the Vaultora password reset page to choose a new password." : "Enter this code on the Vaultora registration page to finish creating your profile."}
        </p>
        <div style="background:#f0fdf9;border:1px solid #a7f3d0;border-radius:12px;padding:24px 8px;text-align:center;">
            <p style="margin:0 0 12px;font-size:12px;letter-spacing:1.5px;font-weight:bold;color:#047857;">VERIFICATION CODE</p>
            <div dir="ltr" style="font-size:32px;letter-spacing:5px;font-weight:bold;color:#0f172a;">${escapeHtml(otp)}</div>
            <p style="margin:12px 0 0;color:#475569;font-size:14px;">Valid for <strong>5 minutes</strong></p>
        </div>
        <p style="margin:22px 0 0;font-size:14px;color:#475569;line-height:22px;">
            If you didn’t request this code, you can ignore this email.
        </p>
    `);
}

function emailLayout(title, preview, content) {
    return `
    <!DOCTYPE html>
    <html lang="en">

    <head>
        <meta charset="UTF-8">
        <meta name="viewport"
              content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
    </head>

    <body style="
        margin:0;
        padding:0;
        background-color:#f1f5f9;
        font-family:Arial,Helvetica,sans-serif;
    ">

        <div style="display:none;max-height:0;overflow:hidden;">
            ${preview}
        </div>

        <table role="presentation" width="100%"
            cellpadding="0" cellspacing="0"
            style="background-color:#f1f5f9;">

            <tr>
                <td align="center" style="padding:35px 12px;">

                    <table role="presentation" width="100%"
                        cellpadding="0" cellspacing="0"
                        style="
                            max-width:600px;
                            background-color:#ffffff;
                            border-radius:16px;
                            overflow:hidden;
                            border:1px solid #e2e8f0;
                        ">

                        <!-- Header -->

                        <tr>
                            <td style="
                                background-color:#0f172a;
                                padding:36px 30px;
                                text-align:center;
                            ">

                                <h1 style="
                                    margin:0;
                                    font-size:32px;
                                    font-weight:700;
                                    letter-spacing:1px;
                                    color:#ffffff;
                                ">
                                    Vault<span style="color:#34d399;">ora</span>
                                </h1>

                                <p style="
                                    margin:10px 0 0;
                                    font-size:12px;
                                    letter-spacing:2px;
                                    color:#cbd5e1;
                                ">
                                    YOUR MONEY. YOUR CONTROL.
                                </p>

                            </td>
                        </tr>

                        <!-- Green accent -->

                        <tr>
                            <td style="
                                height:4px;
                                background-color:#10b981;
                            "></td>
                        </tr>

                        <!-- Main content -->

                        <tr>
                            <td style="padding:36px 30px 15px;">

                                ${content}

                                <!-- Security Reminder -->

                                <div style="
                                    margin-top:20px;
                                    padding:18px;
                                    background-color:#fffbeb;
                                    border-left:4px solid #f59e0b;
                                    border-radius:6px;
                                ">

                                    <p style="
                                        margin:0 0 8px;
                                        font-size:14px;
                                        font-weight:bold;
                                        color:#92400e;
                                    ">
                                        Security reminder
                                    </p>

                                    <p style="
                                        margin:0;
                                        font-size:13px;
                                        color:#92400e;
                                        line-height:22px;
                                    ">
                                        Never share your password, OTP,
                                        or transaction PIN with anyone.
                                        Vaultora will never ask for these
                                        details over email or phone.
                                    </p>

                                </div>

                                <!-- Signature -->

                                <p style="
                                    margin-top:28px;
                                    font-size:15px;
                                    line-height:25px;
                                    color:#475569;
                                ">
                                    Thank you for choosing Vaultora.
                                </p>

                                <p style="
                                    font-size:15px;
                                    line-height:24px;
                                    color:#0f172a;
                                ">
                                    Warm regards,<br>
                                    <strong>Team Vaultora</strong>
                                </p>

                            </td>
                        </tr>

                        <!-- Footer -->

                        <tr>
                            <td style="
                                background-color:#f8fafc;
                                border-top:1px solid #e2e8f0;
                                padding:25px;
                                text-align:center;
                            ">

                                <p style="
                                    margin:0 0 10px;
                                    font-size:18px;
                                    font-weight:bold;
                                    color:#0f172a;
                                ">
                                    Vault<span style="color:#059669;">ora</span>
                                </p>

                                <p style="
                                    margin:0 0 10px;
                                    font-size:12px;
                                    color:#64748b;
                                    line-height:20px;
                                ">
                                    This is an automated email.
                                    Please do not reply directly.
                                </p>

                                <p style="
                                    margin:0 0 10px;
                                    font-size:12px;
                                    color:#64748b;
                                ">
                                    Educational banking simulation.
                                    No real funds are involved.
                                </p>

                                <p style="
                                    margin:0;
                                    font-size:12px;
                                    color:#64748b;
                                ">
                                    &copy; ${new Date().getFullYear()}
                                    Vaultora. All rights reserved.
                                </p>

                            </td>
                        </tr>

                    </table>

                </td>
            </tr>

        </table>

    </body>
    </html>
    `;
};

export { loginAlertTemplate, emailLayout, escapeHtml };