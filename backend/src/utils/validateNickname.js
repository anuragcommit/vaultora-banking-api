import { validateString } from "./validateString.js";
import { ApiError } from "./ApiError.js";

export const validateNickname = (value) => {
    const nickname = validateString(value, "nickname");

    if (nickname.length < 3 || nickname.length > 40) {
        throw new ApiError(400, "Nickname must contain between 3 and 40 characters");
    }

    return nickname;
};
