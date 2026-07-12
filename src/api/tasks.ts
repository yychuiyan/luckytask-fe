import client from "./client";

export interface Task {
  id: number;
  userId: number;
  title: string;
  status: "pool" | "in_progress" | "done" | "closed";
  priority: string;
  startDate: string | null;
  endDate: string | null;
  cycle: string;
  assignee: string | null;
  progress: number;
  remark: string | null;
  createdAt: string;
  updatedAt: string;
  todos?: TodoItem[];
  stats?: {
    totalTodos: number;
    doneTodos: number;
    progress: number;
  };
}

export interface TodoItem {
  id: number;
  taskId: number;
  userId: number;
  title: string;
  status: "pending" | "in_progress" | "done" | "cancelled";
  startDate: string | null;
  dueDate: string | null;
  cycle: string;
  remark: string | null;
  createdAt: string;
  updatedAt: string;
  task?: {
    id: number;
    title: string;
    priority?: string;
    endDate?: string | null;
  } | null;
}

export interface TaskQuery {
  status?: string;
  priority?: string;
  assignee?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface TaskListResponse {
  items: Task[];
  total: number;
  page: number;
  pageSize: number;
}

export function getTasks(query?: TaskQuery) {
  return client.get<any, TaskListResponse>("/tasks", { params: query });
}

export function getTask(id: number) {
  return client.get<any, Task>(`/tasks/${id}`);
}

export function createTask(data: Partial<Task>) {
  return client.post<any, Task>("/tasks", data);
}

export function updateTask(id: number, data: Partial<Task>) {
  return client.patch<any, Task>(`/tasks/${id}`, data);
}

export function deleteTask(id: number) {
  return client.delete<any, { message: string }>(`/tasks/${id}`);
}
