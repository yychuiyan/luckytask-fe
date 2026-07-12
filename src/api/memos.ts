import type { Paginated } from "./client";
import client from "./client";

export interface Memo {
  id: number;
  userId: number;
  title: string;
  content: string | null;
  folder: string;
  projectId: number | null;
  createdAt: string;
  updatedAt: string;
  project?: { id: number; name: string } | null;
}

export interface FolderInfo {
  name: string;
  count: number;
}

export function getMemos(params?: {
  folder?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
}) {
  return client.get<any, Paginated<Memo>>("/memos", { params });
}

export function getFolders() {
  return client.get<any, FolderInfo[]>("/memos/folders");
}

export function createMemo(data: Partial<Memo>) {
  return client.post<any, Memo>("/memos", data);
}

export function updateMemo(id: number, data: Partial<Memo>) {
  return client.patch<any, Memo>(`/memos/${id}`, data);
}

export function deleteMemo(id: number) {
  return client.delete(`/memos/${id}`);
}
