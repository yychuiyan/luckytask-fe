import client from "./client";
import type { TodoItem } from "./tasks";

export interface TodoListResponse {
  items: TodoItem[];
  total: number;
  page: number;
  pageSize: number;
}

export function getTodos(params?: {
  task_id?: number;
  status?: string;
  page?: number;
  pageSize?: number;
}) {
  return client.get<any, TodoListResponse>("/todos", { params });
}

export function createTodo(data: Partial<TodoItem>) {
  return client.post<any, TodoItem>("/todos", data);
}

export function updateTodo(id: number, data: Partial<TodoItem>) {
  return client.patch<any, TodoItem>(`/todos/${id}`, data);
}

export function deleteTodo(id: number) {
  return client.delete<any, { message: string }>(`/todos/${id}`);
}
