import { API_BASE, getAuthHeaders, handleResponse } from "./api";

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  status: "Pending" | "In Progress" | "Completed";
  priority: "Low" | "Medium" | "High";
  dueDate: string;
  progress: number;
  assignedTo?: string;
  createdBy?: string;
  createdAt?: string;
}

export type CreateTaskPayload = Omit<TaskItem, "id" | "createdAt">;
export type UpdateTaskPayload = Partial<Omit<TaskItem, "id" | "createdAt">>;

export const fetchTasks = async (): Promise<TaskItem[]> => {
  const response = await fetch(`${API_BASE}/api/tasks`, {
    headers: { ...getAuthHeaders() },
  });
  const data = await handleResponse(response);
  return data.tasks || [];
};

export const createTask = async (payload: CreateTaskPayload): Promise<TaskItem> => {
  const response = await fetch(`${API_BASE}/api/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.task;
};

export const updateTask = async (id: string, payload: UpdateTaskPayload): Promise<TaskItem> => {
  const response = await fetch(`${API_BASE}/api/tasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.task;
};

export const deleteTask = async (id: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/tasks/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  await handleResponse(response);
};
