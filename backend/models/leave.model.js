import mongoose from "mongoose";

const LeaveSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    userId: { type: String, required: true, trim: true },
    userName: { type: String, default: "", trim: true },
    type: { type: String, enum: ["Casual", "Sick", "Paid"], required: true },
    startDate: { type: String, required: true, trim: true },
    endDate: { type: String, required: true, trim: true },
    reason: { type: String, required: true, trim: true },
    status: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending" },
    appliedDate: { type: String, default: "", trim: true },
    attachment: { type: String, default: "", trim: true },
  },
  { timestamps: true },
);

const Leave = mongoose.model("Leave", LeaveSchema);
export default Leave;
