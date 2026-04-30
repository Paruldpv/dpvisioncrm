import mongoose from "mongoose";

const TaskSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    status: { type: String, enum: ["Pending", "In Progress", "Completed"], default: "Pending" },
    priority: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" },
    dueDate: { type: String, default: "", trim: true },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    assignedTo: { type: String, default: "", trim: true },
    createdBy: { type: String, default: "", trim: true },
  },
  { timestamps: true },
);

const Task = mongoose.model("Task", TaskSchema);
export default Task;
