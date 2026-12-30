import "dotenv/config";
import mongoose from "mongoose";
import { CustomerProfile } from "../src/models/customerProfile.model.js";

const apply = process.argv.length === 3 && process.argv[2] === "--apply";
const filter = {
    profileStatus: { $in: ["INCOMPLETE", "IN_PROGRESS"] },
    vaultoraId: { $type: "string" }
};

try {
    await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false, autoCreate: false });

    if (!apply) {
        console.log("Draft profiles to migrate:", await CustomerProfile.countDocuments(filter));
    } else {
        const result = await CustomerProfile.collection.updateMany(filter, [
            {
                $set: {
                    requestedVaultoraId: {
                        $ifNull: [
                            "$requestedVaultoraId",
                            { $cond: [{ $eq: ["$vaultoraId", ""] }, "$$REMOVE", "$vaultoraId"] }
                        ]
                    },
                    __v: { $add: [{ $ifNull: ["$__v", 0] }, 1] },
                    updatedAt: "$$NOW"
                }
            },
            { $unset: "vaultoraId" }
        ]);

        console.log("Migrated drafts:", result.modifiedCount);
    }
} finally {
    await mongoose.disconnect();
}
