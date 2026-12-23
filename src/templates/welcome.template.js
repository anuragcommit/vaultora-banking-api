const escapeHtml = (value) => {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
};

const welcomeTemplate = (name, email) => {

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);

    const date = new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Kolkata"
    });

    return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport"
              content="width=device-width, initial-scale=1.0">
        <title>Welcome to Vaultora</title>
    </head>

    <body style="
        margin:0;
        padding:0;
        background-color:#f1f5f9;
        font-family:Arial,Helvetica,sans-serif;
    ">

        <div style="display:none;max-height:0;overflow:hidden;">
            Welcome to Vaultora. Your registration is complete.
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
                                    Welcome to Vaultora!
                                </h2>

                                <p style="
                                    margin:0 0 30px;
                                    text-align:center;
                                    color:#64748b;
                                    font-size:15px;
                                    line-height:24px;
                                ">
                                    Your registration is complete.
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
                                    Thank you for joining Vaultora.
                                    Your profile has been created successfully.
                                    You can now sign in and explore your
                                    digital banking dashboard.
                                </p>

                                <!-- Registration details -->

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
                                            REGISTRATION DETAILS
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style="
                                            padding:10px 20px;
                                            font-size:14px;
                                            color:#64748b;
                                        ">
                                            Name
                                        </td>

                                        <td align="right" style="
                                            padding:10px 20px;
                                            font-size:14px;
                                            font-weight:bold;
                                            color:#0f172a;
                                            overflow-wrap:anywhere;
                                        ">
                                            ${safeName}
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style="
                                            padding:10px 20px;
                                            font-size:14px;
                                            color:#64748b;
                                        ">
                                            Email
                                        </td>

                                        <td align="right" style="
                                            padding:10px 20px;
                                            font-size:14px;
                                            color:#0f172a;
                                            word-break:break-all;
                                        ">
                                            ${safeEmail}
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style="
                                            padding:10px 20px;
                                            font-size:14px;
                                            color:#64748b;
                                        ">
                                            Registered on
                                        </td>

                                        <td align="right" style="
                                            padding:10px 20px;
                                            font-size:14px;
                                            color:#0f172a;
                                        ">
                                            ${date}
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style="
                                            padding:12px 20px 20px;
                                            font-size:14px;
                                            color:#64748b;
                                        ">
                                            Registration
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
                                                &#9679; Completed
                                            </span>
                                        </td>
                                    </tr>

                                </table>

                                <!-- Security notice -->

                                <div style="
                                    margin-top:28px;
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

export { welcomeTemplate };