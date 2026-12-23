import Bowser from "bowser";

const getLoginDetails = (req) => {

    const userAgent = req.headers["user-agent"] || "Unknown";

    const parsed = Bowser.parse(userAgent);

    const browser = userAgent.includes("PostmanRuntime")
        ? "Postman"
        : parsed.browser?.name || "Unknown";

    const os = parsed.os?.name || "Unavailable";

    const device = parsed.platform?.type || "Unavailable";

    let ip = req.ip || "Unknown";

    ip = ip.replace(/^::ffff:/, "");

    if (ip === "::1" || ip === "127.0.0.1") {
        ip = "Localhost";
    }

    const now = new Date();

    const date = now.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Kolkata"
    });

    const time = now.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
        timeZone: "Asia/Kolkata"
    });

    return {
        browser,
        os,
        device,
        ip,
        date,
        time
    };
};

export { getLoginDetails };