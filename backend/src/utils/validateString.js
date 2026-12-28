import { ApiError } from "./ApiError.js";

export const validateString = (value, fieldName) => {
    if(typeof value !== "string" || !value.trim()) {
        throw new ApiError(400, `Invalid ${fieldName}`)
    }

    return value.trim();
}