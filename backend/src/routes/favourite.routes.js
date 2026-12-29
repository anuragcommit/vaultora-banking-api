import { Router } from "express";
import jwtVerify from "../middleware/auth.middleware.js";
import { requireCompleteProfile } from "../middleware/requireCompleteProfile.middleware.js";
import { recipientLimiter } from "../middleware/recipientLimiter.js";
import { addFavourite, getFavourites, updateFavourite, removeFavourite } from "../controllers/favourite.controller.js";

const router = Router();

router.route("/")
    .get(jwtVerify, getFavourites)
    .post(jwtVerify, requireCompleteProfile, recipientLimiter, addFavourite);

router.route("/:favouriteId")
    .patch(jwtVerify, requireCompleteProfile, updateFavourite)
    .delete(jwtVerify, requireCompleteProfile, removeFavourite);

export default router;
