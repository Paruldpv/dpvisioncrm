import express from "express";
import { createContact, deleteContact, getContacts, updateContact } from "../controllers/contact.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireAnyAccess } from "../middleware/access.middleware.js";
import { ACCESS_KEYS } from "../constants/access.js";

const router = express.Router();

router.use(authenticate, requireAnyAccess([ACCESS_KEYS.CONTACTS, ACCESS_KEYS.LEADS]));
router.get("/", getContacts);
router.post("/", createContact);
router.patch("/:id", updateContact);
router.delete("/:id", deleteContact);

export default router;
