import Attendance from "../models/attendance.model.js";

const buildId = () => `att-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

export const getAttendance = async (req, res) => {
  try {
    const filter = {};
    if (req.query.userId) filter.userId = req.query.userId;
    if (req.query.date) filter.date = req.query.date;
    const records = await Attendance.find(filter).sort({ createdAt: -1 }).lean();
    return res.status(200).json({ records });
  } catch (error) {
    console.error("Error fetching attendance:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const punchIn = async (req, res) => {
  try {
    const { userId, userName = "", location = "" } = req.body;
    if (!userId) return res.status(400).json({ message: "userId is required" });
    const today = new Date().toISOString().split("T")[0];
    const existing = await Attendance.findOne({ userId, date: today });
    if (existing) return res.status(400).json({ message: "Already punched in today" });
    const punchInTime = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    const record = await Attendance.create({
      id: buildId(), userId: String(userId).trim(), userName: String(userName).trim(),
      date: today, punchIn: punchInTime, punchOut: "", location: String(location).trim(), status: "Present",
    });
    return res.status(201).json({ record });
  } catch (error) {
    console.error("Error punch in:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const punchOut = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ message: "userId is required" });
    const today = new Date().toISOString().split("T")[0];
    const punchOutTime = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    const record = await Attendance.findOneAndUpdate(
      { userId, date: today },
      { punchOut: punchOutTime },
      { new: true },
    );
    if (!record) return res.status(404).json({ message: "No punch-in record found for today" });
    return res.status(200).json({ record });
  } catch (error) {
    console.error("Error punch out:", error);
    return res.status(500).json({ message: "Server error" });
  }
};
