import mongoose from "mongoose";

const ITRequestSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    userId: { type: String, required: true, trim: true },
    userName: { type: String, default: "", trim: true },
    type: { type: String, enum: ["Service Request", "Equipment Request"], required: true },
    subject: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    status: { type: String, enum: ["Open", "Resolved", "Pending Approval"], default: "Open" },
    priority: { type: String, enum: ["Urgent", "Standard", "Low"], default: "Standard" },
  },
  { timestamps: true },
);

const ITRequest = mongoose.model("ITRequest", ITRequestSchema);
export default ITRequest;
