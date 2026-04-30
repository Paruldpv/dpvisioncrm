import express from "express";
import { createDeal, deleteDeal, getDeals, updateDeal } from "../controllers/deal.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireAccess } from "../middleware/access.middleware.js";
import { ACCESS_KEYS } from "../constants/access.js";

const router = express.Router();

router.use(authenticate, requireAccess(ACCESS_KEYS.PIPELINE));
router.get("/", getDeals);
router.post("/", createDeal);
router.patch("/:id", updateDeal);
router.delete("/:id", deleteDeal);

export default router;
