import express from "express";
import { getAttendance, punchIn, punchOut } from "../controllers/attendance.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = express.Router();
router.use(authenticate);
router.get("/", getAttendance);
router.post("/punch-in", punchIn);
router.post("/punch-out", punchOut);
export default router;
