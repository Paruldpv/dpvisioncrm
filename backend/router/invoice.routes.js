import express from 'express';
import {
  createInvoice,
  deleteInvoice,
  getInvoices,
  updateInvoice,
  updateInvoiceStatus,
} from '../controllers/invoice.controller.js';
import { authenticate } from "../middleware/auth.middleware.js";
import { requireAccess } from "../middleware/access.middleware.js";
import { ACCESS_KEYS } from "../constants/access.js";

const router = express.Router();

router.use(authenticate, requireAccess(ACCESS_KEYS.BILLING));
router.post('/', createInvoice);
router.get('/', getInvoices);
router.patch('/:id', updateInvoice);
router.patch('/:id/status', updateInvoiceStatus);
router.delete('/:id', deleteInvoice);

export default router;
