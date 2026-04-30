import ITRequest from "../models/itrequest.model.js";

const buildId = () => `it-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

export const getITRequests = async (req, res) => {
  try {
    const filter = {};
    if (req.query.userId) filter.userId = req.query.userId;
    const requests = await ITRequest.find(filter).sort({ createdAt: -1 }).lean();
    return res.status(200).json({ requests });
  } catch (error) {
    console.error("Error fetching IT requests:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const createITRequest = async (req, res) => {
  try {
    const { userId, userName = "", type, subject, description = "", priority = "Standard" } = req.body;
    if (!userId || !type || !subject) {
      return res.status(400).json({ message: "userId, type, and subject are required" });
    }
    const request = await ITRequest.create({
      id: buildId(), userId: String(userId).trim(), userName: String(userName).trim(),
      type, subject: String(subject).trim(), description: String(description).trim(),
      status: "Open", priority,
    });
    return res.status(201).json({ request });
  } catch (error) {
    console.error("Error creating IT request:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateITRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = {};
    const fields = ["status", "subject", "description", "priority"];
    fields.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
    const request = await ITRequest.findOneAndUpdate({ id }, updates, { new: true, runValidators: true });
    if (!request) return res.status(404).json({ message: "IT request not found" });
    return res.status(200).json({ request });
  } catch (error) {
    console.error("Error updating IT request:", error);
    return res.status(500).json({ message: "Server error" });
  }
};
