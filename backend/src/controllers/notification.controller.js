import { asyncHandler } from "../utils/asynchandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import mongoose from "mongoose";
import { Notification } from "../models/notification.model.js";
import { validateString } from "../utils/validateString.js";

const fields = "type title message isRead readAt transaction account createdAt";


export const getNotifications = asyncHandler(async (req, res) => {
    const { page = "1", limit = "10", type, isRead } = req.query;
    const pageNumber = Number(page);
    const limitNumber = Number(limit);
    const skip = (pageNumber - 1) * limitNumber;

    if (
        typeof page !== "string" || typeof limit !== "string" ||
        !/^[1-9]\d*$/.test(page) || !/^[1-9]\d*$/.test(limit) ||
        limitNumber > 100 || !Number.isSafeInteger(pageNumber) || !Number.isSafeInteger(skip)
    ) {
        throw new ApiError(400, "Invalid page and limit filter");
    }

    const filter = { user: req.user.userId };

    if (type !== undefined) {
        filter.type = validateString(type, "notification type").toUpperCase();

        if (!Notification.schema.path("type").enumValues.includes(filter.type)) {
            throw new ApiError(400, "Invalid notification type");
        }
    }

    if (isRead !== undefined) {
        if (!["true", "false"].includes(isRead)) {
            throw new ApiError(400, "Invalid read status");
        }

        filter.isRead = isRead === "true";
    }

    const [notifications, totalNotifications] = await Promise.all([
        Notification.find(filter)
            .select(fields)
            .sort({ createdAt: -1, _id: -1 })
            .skip(skip)
            .limit(limitNumber)
            .lean(),
        Notification.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(totalNotifications / limitNumber);
    const pagination = {
        currentPage: pageNumber,
        limit: limitNumber,
        totalNotifications,
        totalPages,
        hasNextPage: pageNumber < totalPages,
        hasPreviousPage: pageNumber > 1
    };

    return res.status(200).json(new ApiResponse(
        200,
        { notifications, pagination },
        "Notifications fetched successfully"
    ));
});


export const markNotificationAsRead = asyncHandler(async (req, res) => {
    const { notificationId } = req.params;

    if (!mongoose.isObjectIdOrHexString(notificationId)) {
        throw new ApiError(400, "Invalid notification ID");
    }

    const filter = { _id: notificationId, user: req.user.userId };
    let notification = await Notification.findOneAndUpdate(
        { ...filter, isRead: false },
        { $set: { isRead: true, readAt: new Date() } },
        { returnDocument: "after" }
    ).select(fields);

    if (!notification) {
        notification = await Notification.findOne(filter).select(fields);
    }

    if (!notification) {
        throw new ApiError(404, "Notification not found");
    }

    return res.status(200).json(new ApiResponse(200, notification, "Notification marked as read"));
});


export const markAllNotificationsAsRead = asyncHandler(async (req, res) => {
    const result = await Notification.updateMany(
        { user: req.user.userId, isRead: false },
        { $set: { isRead: true, readAt: new Date() } }
    );

    return res.status(200).json(new ApiResponse(
        200,
        { modifiedCount: result.modifiedCount },
        "Notifications marked as read"
    ));
});


export const getUnreadNotificationCount = asyncHandler(async (req, res) => {
    const unreadCount = await Notification.countDocuments({ user: req.user.userId, isRead: false });

    return res.status(200).json(new ApiResponse(200, { unreadCount }, "Unread count fetched successfully"));
});
