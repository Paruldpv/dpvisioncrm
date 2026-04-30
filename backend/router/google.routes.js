import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireAccess } from "../middleware/access.middleware.js";
import { ACCESS_KEYS } from "../constants/access.js";
import {
  getGoogleAuthUrl,
  googleOAuthCallback,
  scheduleDemoWithGoogle,
  syncDemoWithGoogle,
} from "../controllers/google.controller.js";

const router = express.Router();

router.get("/auth-url", authenticate, requireAccess(ACCESS_KEYS.DEMO), getGoogleAuthUrl);
router.get("/callback", googleOAuthCallback);
router.post("/schedule-demo", authenticate, requireAccess(ACCESS_KEYS.DEMO), scheduleDemoWithGoogle);
router.post("/sync-demo/:id", authenticate, requireAccess(ACCESS_KEYS.DEMO), syncDemoWithGoogle);

export default router;
