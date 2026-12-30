import { asyncHandler } from "../utils/asynchandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { NotificationPreference, defaultPreferences } from "../models/notificationPreference.model.js";

const fields = Object.keys(defaultPreferences);


export const getNotificationPreferences = asyncHandler(async (req, res) => {
    const preferences = await NotificationPreference.findOne({ user: req.user.userId })
        .select(fields.join(" ") + " -_id")
        .lean();

    return res.status(200).json(new ApiResponse(
        200,
        { ...defaultPreferences, ...preferences },
        "Notification preferences fetched successfully"
    ));
});


export const updateNotificationPreferences = asyncHandler(async (req, res) => {
    const updates = req.body || {};
    const keys = Object.keys(updates);

    if (!keys.length || keys.some(key => !fields.includes(key) || typeof updates[key] !== "boolean")) {
        throw new ApiError(400, "Provide supported Boolean preferences only");
    }

    const filter = { user: req.user.userId };
    const update = (upsert) => NotificationPreference.findOneAndUpdate(
        filter,
        { $set: updates },
        { upsert, runValidators: true, returnDocument: "after" }
    ).select(fields.join(" ") + " -_id");

    let preferences;

    try {
        preferences = await update(true);
    } catch (error) {
        if (error.code !== 11000) {
            throw error;
        }

        preferences = await update(false);
    }

    return res.status(200).json(new ApiResponse(
        200,
        preferences,
        "Notification preferences updated successfully"
    ));
});
