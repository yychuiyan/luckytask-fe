import client from './client';
import type { Paginated } from './client';

export interface Repo {
  id: number;
  userId: number;
  owner: string;
  repo: string;
  projectId: number | null;
  createdAt: string;
  updatedAt: string;
  project?: { id: number; name: string } | null;
}

export interface ContributionDay {
  date: string;
  count: number;
  color: string;
}

export interface ContributionData {
  owner: string;
  totalContributions: number;
  weeks: ContributionDay[][];
}

export function getRepos(page = 1, pageSize = 10) {
  return client.get<any, Paginated<Repo>>('/repos', { params: { page, pageSize } });
}

export function createRepo(data: { owner: string; repo: string; projectId?: number }) {
  return client.post<any, Repo>('/repos', data);
}

export function updateRepo(id: number, data: { projectId?: number | null }) {
  return client.patch<any, Repo>(`/repos/${id}`, data);
}

export function deleteRepo(id: number) {
  return client.delete(`/repos/${id}`);
}

export function getContributions(owner: string) {
  return client.get<any, ContributionData | null>('/repos/contributions', { params: { owner } });
}
