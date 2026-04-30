import express from "express";
import { createUser, deleteUser, listUsers, updateUser, updateUserPassword } from "../controllers/user.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireAccess } from "../middleware/access.middleware.js";
import { ACCESS_KEYS } from "../constants/access.js";

const router = express.Router();

router.get("/", authenticate, listUsers);
router.use(authenticate, requireAccess(ACCESS_KEYS.USER_MANAGEMENT));
router.post("/", createUser);
router.patch("/:id", updateUser);
router.patch("/:id/password", updateUserPassword);
router.delete("/:id", deleteUser);

export default router;
