import Leave from "../models/leave.model.js";

const buildId = () => `leave-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

export const getLeaves = async (req, res) => {
  try {
    const filter = {};
    if (req.query.userId) filter.userId = req.query.userId;
    const leaves = await Leave.find(filter).sort({ createdAt: -1 }).lean();
    return res.status(200).json({ leaves });
  } catch (error) {
    console.error("Error fetching leaves:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const createLeave = async (req, res) => {
  try {
    const { userId, userName = "", type, startDate, endDate, reason, appliedDate = "", attachment = "" } = req.body;
    if (!userId || !type || !startDate || !reason) {
      return res.status(400).json({ message: "userId, type, startDate, and reason are required" });
    }
    const leave = await Leave.create({
      id: buildId(), userId: String(userId).trim(), userName: String(userName).trim(),
      type, startDate: String(startDate).trim(), endDate: String(endDate || startDate).trim(),
      reason: String(reason).trim(), status: "Pending",
      appliedDate: String(appliedDate || new Date().toISOString().split("T")[0]).trim(),
      attachment: String(attachment).trim(),
    });
    return res.status(201).json({ leave });
  } catch (error) {
    console.error("Error creating leave:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateLeave = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = {};
    const fields = ["status", "reason", "startDate", "endDate", "type"];
    fields.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
    const leave = await Leave.findOneAndUpdate({ id }, updates, { new: true, runValidators: true });
    if (!leave) return res.status(404).json({ message: "Leave not found" });
    return res.status(200).json({ leave });
  } catch (error) {
    console.error("Error updating leave:", error);
    return res.status(500).json({ message: "Server error" });
  }
};
