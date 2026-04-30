import express from "express";
import {
  addFollowUp,
  addRecording,
  createDemo,
  getDemoById,
  getDemos,
  updateDemo,
} from "../controllers/demo.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireAccess } from "../middleware/access.middleware.js";
import { ACCESS_KEYS } from "../constants/access.js";

const router = express.Router();

router.use(authenticate, requireAccess(ACCESS_KEYS.DEMO));
router.get("/", getDemos);
router.get("/:id", getDemoById);
router.post("/", createDemo);
router.patch("/:id", updateDemo);
router.post("/:id/follow-ups", addFollowUp);
router.post("/:id/recordings", addRecording);

export default router;
