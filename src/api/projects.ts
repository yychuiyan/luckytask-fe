import type { Paginated } from "./client";
import client from "./client";

export interface Project {
  id: number;
  userId: number;
  name: string;
  description: string | null;
  status: "planning" | "in_progress" | "archived";
  createdAt: string;
  updatedAt: string;
}

export function getProjects(status?: string, page = 1, pageSize = 10) {
  return client.get<any, Paginated<Project>>("/projects", {
    params: { ...(status ? { status } : {}), page, pageSize },
  });
}

export function getProject(id: number) {
  return client.get<any, Project>(`/projects/${id}`);
}

export function createProject(data: Partial<Project>) {
  return client.post<any, Project>("/projects", data);
}

export function updateProject(id: number, data: Partial<Project>) {
  return client.patch<any, Project>(`/projects/${id}`, data);
}

export function deleteProject(id: number) {
  return client.delete(`/projects/${id}`);
}
