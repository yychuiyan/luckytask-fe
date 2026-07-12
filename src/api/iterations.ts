import type { Paginated } from "./client";
import client from "./client";

export interface Iteration {
  id: number;
  projectId: number;
  userId: number;
  name: string;
  startDate: string;
  endDate: string;
  status: "planning" | "in_progress" | "done";
  remark: string | null;
  createdAt: string;
  updatedAt: string;
  project?: { id: number; name: string };
}

export function getIterations(projectId?: number, page = 1, pageSize = 10) {
  return client.get<any, Paginated<Iteration>>("/iterations", {
    params: { ...(projectId ? { projectId } : {}), page, pageSize },
  });
}

export function createIteration(data: Partial<Iteration>) {
  return client.post<any, Iteration>("/iterations", data);
}

export function updateIteration(id: number, data: Partial<Iteration>) {
  return client.patch<any, Iteration>(`/iterations/${id}`, data);
}

export function deleteIteration(id: number) {
  return client.delete(`/iterations/${id}`);
}
