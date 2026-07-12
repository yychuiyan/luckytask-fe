import type { Paginated } from "./client";
import client from "./client";

export interface Requirement {
  id: number;
  autoId: string;
  projectId: number;
  iterationId: number | null;
  userId: number;
  title: string;
  priority: "urgent" | "high" | "medium" | "low";
  status: "pending" | "todo" | "in_progress" | "testing" | "done" | "cancelled";
  description: string | null;
  acceptanceCriteria: { text: string; done: boolean }[] | null;
  githubIssue: string | null;
  createdAt: string;
  updatedAt: string;
  iteration?: { id: number; name: string; status?: string } | null;
  project?: { id: number; name: string; status?: string };
}

export function getRequirement(id: number) {
  return client.get<any, Requirement>(`/requirements/${id}`);
}

export function getRequirements(params?: {
  projectId?: number;
  iterationId?: number;
  status?: string;
  priority?: string;
  page?: number;
  pageSize?: number;
}) {
  return client.get<any, Paginated<Requirement>>("/requirements", { params: params || {} });
}

export function createRequirement(data: Partial<Requirement>) {
  return client.post<any, Requirement>("/requirements", data);
}

export function updateRequirement(id: number, data: Partial<Requirement>) {
  return client.patch<any, Requirement>(`/requirements/${id}`, data);
}

export function deleteRequirement(id: number) {
  return client.delete(`/requirements/${id}`);
}
