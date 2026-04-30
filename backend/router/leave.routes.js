import express from "express";
import { getLeaves, createLeave, updateLeave } from "../controllers/leave.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = express.Router();
router.use(authenticate);
router.get("/", getLeaves);
router.post("/", createLeave);
router.patch("/:id", updateLeave);
export default router;
