import Task from "../models/task.model.js";

const buildId = () => `task-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

export const getTasks = async (req, res) => {
  try {
    const filter = {};
    if (req.query.assignedTo) filter.assignedTo = req.query.assignedTo;
    const tasks = await Task.find(filter).sort({ createdAt: -1 }).lean();
    return res.status(200).json({ tasks });
  } catch (error) {
    console.error("Error fetching tasks:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const createTask = async (req, res) => {
  try {
    const { title, description = "", status = "Pending", priority = "Medium", dueDate = "", progress = 0, assignedTo = "", createdBy = "" } = req.body;
    if (!title) return res.status(400).json({ message: "title is required" });
    const task = await Task.create({
      id: buildId(), title: String(title).trim(), description: String(description).trim(),
      status, priority, dueDate: String(dueDate).trim(), progress: Number(progress) || 0,
      assignedTo: String(assignedTo).trim(), createdBy: String(createdBy).trim(),
    });
    return res.status(201).json({ task });
  } catch (error) {
    console.error("Error creating task:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = {};
    const fields = ["title", "description", "status", "priority", "dueDate", "assignedTo"];
    fields.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
    if (req.body.progress !== undefined) updates.progress = Math.max(0, Math.min(100, Number(req.body.progress) || 0));
    const task = await Task.findOneAndUpdate({ id }, updates, { new: true, runValidators: true });
    if (!task) return res.status(404).json({ message: "Task not found" });
    return res.status(200).json({ task });
  } catch (error) {
    console.error("Error updating task:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    const task = await Task.findOneAndDelete({ id });
    if (!task) return res.status(404).json({ message: "Task not found" });
    return res.status(200).json({ message: "Task deleted" });
  } catch (error) {
    console.error("Error deleting task:", error);
    return res.status(500).json({ message: "Server error" });
  }
};
