import Deal from "../models/deal.model.js";
import { ROLE_SUPER_ADMIN } from "../constants/roles.js";

const allowedStages = ["Lead", "Qualified", "Proposal", "Negotiation", "Closed Won", "Closed Lost", "Not Interested"];
const allowedPriorities = ["Low", "Medium", "High"];
const terminalStages = ["Closed Lost", "Not Interested"];
const formatReferralDate = () => new Date().toISOString().split("T")[0];
const formatSavedDateTime = () => new Date().toISOString();
const normalizeStoredPdf = (value) => {
  if (!value || typeof value !== "object") return null;
  return {
    fileName: String(value.fileName || "").trim(),
    mimeType: String(value.mimeType || "application/pdf").trim() || "application/pdf",
    dataUrl: String(value.dataUrl || "").trim(),
    uploadedAt: String(value.uploadedAt || formatSavedDateTime()).trim(),
  };
};

const buildDealId = () => `deal-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

export const getDeals = async (_req, res) => {
  try {
    const deals = await Deal.find().sort({ createdAt: -1 }).lean();
    return res.status(200).json({ deals });
  } catch (error) {
    console.error("Error fetching deals:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const createDeal = async (req, res) => {
  try {
    const {
      title,
      company,
      value,
      stage = "Lead",
      terminalSourceStage = null,
      referredAt = formatReferralDate(),
      contactName = "",
      probability = 25,
      expectedClose = "",
      priority = "Medium",
      note = "",
      score = 50,
      phone = "",
      logs = [],
      proposalDocument = null,
      proposalSavedAt = "",
      proposalPdf = null,
      agreementDocument = null,
      agreementSavedAt = "",
      agreementPdf = null,
    } = req.body;

    if (!title || !company || value === undefined || value === null) {
      return res.status(400).json({ message: "title, company, and value are required" });
    }

    const numericValue = Number(value);
    if (!Number.isFinite(numericValue) || numericValue < 0) {
      return res.status(400).json({ message: "value must be a valid non-negative number" });
    }

    if (!allowedStages.includes(stage)) {
      return res.status(400).json({ message: "Invalid deal stage" });
    }

    if (!allowedPriorities.includes(priority)) {
      return res.status(400).json({ message: "Invalid deal priority" });
    }

    const deal = await Deal.create({
      id: buildDealId(),
      title: String(title).trim(),
      company: String(company).trim(),
      value: numericValue,
      stage,
      terminalSourceStage: terminalSourceStage && allowedStages.includes(terminalSourceStage) ? terminalSourceStage : null,
      referredAt: String(referredAt || formatReferralDate()).trim(),
      contactName: String(contactName || "").trim(),
      probability: Math.max(0, Math.min(100, Number(probability) || 0)),
      expectedClose: String(expectedClose || "").trim(),
      priority,
      note: String(note || "").trim(),
      score: Math.max(0, Math.min(100, Number(score) || 50)),
      phone: String(phone || "").trim(),
      logs: Array.isArray(logs) ? logs : [],
      proposalDocument,
      proposalSavedAt: String(proposalSavedAt || "").trim(),
      proposalPdf: normalizeStoredPdf(proposalPdf),
      agreementDocument,
      agreementSavedAt: String(agreementSavedAt || "").trim(),
      agreementPdf: normalizeStoredPdf(agreementPdf),
    });

    return res.status(201).json({ deal });
  } catch (error) {
    console.error("Error creating deal:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateDeal = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = {};
    const existingDeal = await Deal.findOne({ id });

    if (!existingDeal) {
      return res.status(404).json({ message: "Deal not found" });
    }

    if (req.body.stage !== undefined) {
      if (!allowedStages.includes(req.body.stage)) {
        return res.status(400).json({ message: "Invalid deal stage" });
      }
      updates.stage = req.body.stage;
      updates.referredAt = formatReferralDate();

      if (terminalStages.includes(req.body.stage)) {
        if (!terminalStages.includes(existingDeal.stage)) {
          updates.terminalSourceStage = existingDeal.stage;
        } else if (existingDeal.terminalSourceStage) {
          updates.terminalSourceStage = existingDeal.terminalSourceStage;
        }
      } else {
        updates.terminalSourceStage = null;
      }
    }

    if (req.body.title !== undefined) updates.title = String(req.body.title).trim();
    if (req.body.company !== undefined) updates.company = String(req.body.company).trim();
    if (req.body.contactName !== undefined) updates.contactName = String(req.body.contactName).trim();
    if (req.body.expectedClose !== undefined) updates.expectedClose = String(req.body.expectedClose).trim();
    if (req.body.referredAt !== undefined) updates.referredAt = String(req.body.referredAt || "").trim();

    if (req.body.value !== undefined) {
      const numericValue = Number(req.body.value);
      if (!Number.isFinite(numericValue) || numericValue < 0) {
        return res.status(400).json({ message: "value must be a valid non-negative number" });
      }
      updates.value = numericValue;
    }

    if (req.body.probability !== undefined) {
      updates.probability = Math.max(0, Math.min(100, Number(req.body.probability) || 0));
    }

    if (req.body.priority !== undefined) {
      if (!allowedPriorities.includes(req.body.priority)) {
        return res.status(400).json({ message: "Invalid deal priority" });
      }
      updates.priority = req.body.priority;
    }

    if (req.body.note !== undefined) {
      updates.note = String(req.body.note || "").trim();
    }

    if (req.body.score !== undefined) {
      updates.score = Math.max(0, Math.min(100, Number(req.body.score) || 0));
    }

    if (req.body.phone !== undefined) {
      updates.phone = String(req.body.phone || "").trim();
    }

    if (req.body.logs !== undefined) {
      updates.logs = Array.isArray(req.body.logs) ? req.body.logs : [];
    }

    if (req.body.proposalDocument !== undefined) {
      updates.proposalDocument = req.body.proposalDocument || null;
      updates.proposalSavedAt = req.body.proposalDocument ? formatSavedDateTime() : "";
    }

    if (req.body.proposalPdf !== undefined) {
      const normalizedProposalPdf = normalizeStoredPdf(req.body.proposalPdf);
      updates.proposalPdf = normalizedProposalPdf;
      if (normalizedProposalPdf) {
        updates.proposalSavedAt = normalizedProposalPdf.uploadedAt || formatSavedDateTime();
        if (req.body.stage === undefined) {
          updates.stage = "Negotiation";
          updates.referredAt = formatReferralDate();
        }
      }
    }

    if (req.body.agreementDocument !== undefined) {
      updates.agreementDocument = req.body.agreementDocument || null;
      updates.agreementSavedAt = req.body.agreementDocument ? formatSavedDateTime() : "";
    }

    if (req.body.agreementPdf !== undefined) {
      const normalizedAgreementPdf = normalizeStoredPdf(req.body.agreementPdf);
      updates.agreementPdf = normalizedAgreementPdf;
      if (normalizedAgreementPdf) {
        updates.agreementSavedAt = normalizedAgreementPdf.uploadedAt || formatSavedDateTime();
        if (req.body.stage === undefined) {
          updates.stage = "Negotiation";
          updates.referredAt = formatReferralDate();
        }
      }
    }

    const deal = await Deal.findOneAndUpdate({ id }, updates, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({ deal });
  } catch (error) {
    console.error("Error updating deal:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const deleteDeal = async (req, res) => {
  try {
    const actor = req.user;
    if (!actor) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (actor.role !== ROLE_SUPER_ADMIN) {
      return res.status(403).json({ message: "Only Super Admin can delete deals" });
    }

    const { id } = req.params;
    const deal = await Deal.findOneAndDelete({ id });

    if (!deal) {
      return res.status(404).json({ message: "Deal not found" });
    }

    return res.status(200).json({ message: "Deal deleted" });
  } catch (error) {
    console.error("Error deleting deal:", error);
    return res.status(500).json({ message: "Server error" });
  }
};
