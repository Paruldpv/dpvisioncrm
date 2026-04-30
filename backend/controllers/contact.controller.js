import Contact from "../models/contact.model.js";
import { ROLE_SUPER_ADMIN } from "../constants/roles.js";

const allowedLeadSources = ["Meta", "WhatsApp", "Direct"];
const allowedStatuses = ["Active", "Inactive", "Pending"];

const buildContactId = () => `contact-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

export const getContacts = async (_req, res) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 }).lean();
    return res.status(200).json({ contacts });
  } catch (error) {
    console.error("Error fetching contacts:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const createContact = async (req, res) => {
  try {
    const {
      name,
      email,
      phone = "",
      projectName = "",
      company,
      lastContacted = new Date().toISOString().split("T")[0],
      leadSource = "Direct",
      status = "Pending",
      lastMessage = "",
      gstNumber = "",
      address = "",
      assignedTo = "",
    } = req.body;

    if (!name || !email || !company) {
      return res.status(400).json({ message: "name, email, and company are required" });
    }

    if (!allowedLeadSources.includes(leadSource)) {
      return res.status(400).json({ message: "Invalid lead source" });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid contact status" });
    }

    const contact = await Contact.create({
      id: buildContactId(),
      name: String(name).trim(),
      email: String(email).trim(),
      phone: String(phone || "").trim(),
      projectName: String(projectName || "").trim(),
      company: String(company).trim(),
      lastContacted: String(lastContacted).trim(),
      leadSource,
      status,
      lastMessage: String(lastMessage || "").trim(),
      gstNumber: String(gstNumber || "").trim(),
      address: String(address || "").trim(),
      assignedTo: String(assignedTo || "").trim(),
    });

    return res.status(201).json({ contact });
  } catch (error) {
    console.error("Error creating contact:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateContact = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = {};

    const stringFields = [
      "name",
      "email",
      "phone",
      "projectName",
      "company",
      "lastContacted",
      "lastMessage",
      "gstNumber",
      "address",
      "assignedTo",
    ];

    for (const field of stringFields) {
      if (req.body[field] !== undefined) {
        updates[field] = String(req.body[field] || "").trim();
      }
    }

    if (req.body.leadSource !== undefined) {
      if (!allowedLeadSources.includes(req.body.leadSource)) {
        return res.status(400).json({ message: "Invalid lead source" });
      }
      updates.leadSource = req.body.leadSource;
    }

    if (req.body.status !== undefined) {
      if (!allowedStatuses.includes(req.body.status)) {
        return res.status(400).json({ message: "Invalid contact status" });
      }
      updates.status = req.body.status;
    }

    const contact = await Contact.findOneAndUpdate({ id }, updates, {
      new: true,
      runValidators: true,
    });

    if (!contact) {
      return res.status(404).json({ message: "Contact not found" });
    }

    return res.status(200).json({ contact });
  } catch (error) {
    console.error("Error updating contact:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const deleteContact = async (req, res) => {
  try {
    const actor = req.user;
    if (!actor) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (actor.role !== ROLE_SUPER_ADMIN) {
      return res.status(403).json({ message: "Only Super Admin can delete contacts" });
    }

    const { id } = req.params;
    const contact = await Contact.findOneAndDelete({ id });

    if (!contact) {
      return res.status(404).json({ message: "Contact not found" });
    }

    return res.status(200).json({ message: "Contact deleted" });
  } catch (error) {
    console.error("Error deleting contact:", error);
    return res.status(500).json({ message: "Server error" });
  }
};
