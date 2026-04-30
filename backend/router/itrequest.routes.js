import express from "express";
import { getITRequests, createITRequest, updateITRequest } from "../controllers/itrequest.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = express.Router();
router.use(authenticate);
router.get("/", getITRequests);
router.post("/", createITRequest);
router.patch("/:id", updateITRequest);
export default router;
