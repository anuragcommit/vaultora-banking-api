import { ApiError } from "./ApiError.js";

export const validateDateOfBirth = (value, minimumAge = 18) => {

    if (typeof value !== "string" || !value.trim()) {
        throw new ApiError(400, "Date of birth is required");
    }

    const sanitizedDate = value.trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(sanitizedDate)) {
        throw new ApiError(400, "Date must be in YYYY-MM-DD format");
    }

    const dob = new Date(sanitizedDate);

    if (Number.isNaN(dob.getTime())) {
        throw new ApiError(400, "Invalid date of birth");
    }

    if (dob.toISOString().split("T")[0] !== sanitizedDate) {
        throw new ApiError(400, "Invalid calendar date");
    }

    const today = new Date();

    const [currentDay, currentMonth, currentYear] =
        new Intl.DateTimeFormat("en-GB", {
            timeZone: "Asia/Kolkata",
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        }).format(today).split("/").map(Number);

    const birthYear = dob.getUTCFullYear();
    const birthMonth = dob.getUTCMonth() + 1;
    const birthDay = dob.getUTCDate();

    const currentDate = Date.UTC(
        currentYear,
        currentMonth - 1,
        currentDay
    );

    if (dob.getTime() > currentDate) {
        throw new ApiError(400, "Date of birth cannot be in the future");
    }

    let age = currentYear - birthYear;

    if (
        currentMonth < birthMonth ||
        (currentMonth === birthMonth && currentDay < birthDay)
    ) {
        age--;
    }

    if (age < minimumAge) {
        throw new ApiError(
            400,
            `You must be at least ${minimumAge} years old`
        );
    }

    return dob;
};