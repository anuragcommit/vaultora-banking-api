import { ApiError } from "./ApiError.js";

export const parseDate = (value) => {

    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        throw new ApiError(400, "Invalid date format. Use YYYY-MM-DD");
    }

    const date = new Date(value);

    if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().split("T")[0] !== value
    ) {
        throw new ApiError(400, "Invalid calendar date");
    }

    return new Date(`${value}T00:00:00+05:30`);
};