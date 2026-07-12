import client from "./client";

export interface AdminUser {
  id: number;
  username: string;
  nickname: string;
  role: "admin" | "user" | "guest";
  createdAt: string;
  updatedAt: string;
}

export interface MenuPerm {
  read: boolean;
  write: boolean;
  label: string;
  children?: Record<string, MenuPerm>;
}

export interface MenuConfig {
  [role: string]: Record<string, MenuPerm>;
}

export function getUsers() {
  return client.get<any, AdminUser[]>("/admin/users");
}

export function updateUser(
  userId: number,
  data: { role?: string; nickname?: string; username?: string; password?: string },
) {
  return client.patch(`/admin/users/${userId}`, data);
}

export function deleteUser(userId: number) {
  return client.delete(`/admin/users/${userId}`);
}

export function createUser(data: {
  username: string;
  nickname: string;
  role: string;
  password: string;
}) {
  return client.post<any, AdminUser>("/admin/users", data);
}

export function getMenuConfig() {
  return client.get<any, MenuConfig>("/admin/menu-config");
}

export function saveMenuConfig(role: string, config: Record<string, MenuPerm>) {
  return client.put(`/admin/menu-config/${role}`, config);
}
