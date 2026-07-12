import type { Paginated } from "./client";
import client from "./client";

export interface Bug {
  id: number;
  autoId: string;
  projectId: number;
  iterationId: number | null;
  requirementId: number | null;
  userId: number;
  title: string;
  severity: "critical" | "major" | "minor" | "trivial";
  status: "pending" | "todo" | "in_progress" | "verifying" | "closed";
  reproduceSteps: string | null;
  expectedResult: string | null;
  actualResult: string | null;
  environment: string | null;
  githubIssue: string | null;
  attachment: string | null;
  remark: string | null;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
  iteration?: { id: number; name: string; status?: string } | null;
  requirement?: { id: number; autoId: string; title: string } | null;
  project?: { id: number; name: string; status?: string };
}

export function getBug(id: number) {
  return client.get<any, Bug>(`/bugs/${id}`);
}

export function getBugs(params?: {
  projectId?: number;
  iterationId?: number;
  status?: string;
  severity?: string;
  page?: number;
  pageSize?: number;
}) {
  return client.get<any, Paginated<Bug>>("/bugs", { params: params || {} });
}

export function createBug(data: Partial<Bug>) {
  return client.post<any, Bug>("/bugs", data);
}

export function updateBug(id: number, data: Partial<Bug>) {
  return client.patch<any, Bug>(`/bugs/${id}`, data);
}

export function deleteBug(id: number) {
  return client.delete(`/bugs/${id}`);
}
