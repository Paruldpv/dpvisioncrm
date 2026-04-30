import express from "express";
import { getProfile, updateProfile } from "../controllers/profile.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireAccess } from "../middleware/access.middleware.js";
import { ACCESS_KEYS } from "../constants/access.js";

const router = express.Router();

router.use(authenticate, requireAccess(ACCESS_KEYS.PROFILE));
router.get("/", getProfile);
router.patch("/", updateProfile);

export default router;
