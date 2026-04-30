import mongoose from "mongoose";

const AttendanceSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    userId: { type: String, required: true, trim: true },
    userName: { type: String, default: "", trim: true },
    date: { type: String, required: true, trim: true },
    punchIn: { type: String, default: "", trim: true },
    punchOut: { type: String, default: "", trim: true },
    location: { type: String, default: "", trim: true },
    status: { type: String, enum: ["Present", "Absent", "Half Day", "WFH"], default: "Present" },
  },
  { timestamps: true },
);

const Attendance = mongoose.model("Attendance", AttendanceSchema);
export default Attendance;
