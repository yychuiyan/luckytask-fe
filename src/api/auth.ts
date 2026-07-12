import client from "./client";

export interface User {
  id: number;
  username: string;
  nickname: string;
  avatarUrl: string | null;
  role?: "admin" | "user" | "guest";
  createdAt: string;
}

export async function register(data: { username: string; password: string; nickname: string }) {
  return client.post<any, { token: string; user: User }>("/auth/register", data);
}

export async function login(data: {
  username: string;
  password: string;
  captchaId: string;
  captchaCode: string;
}) {
  return client.post<any, { token: string; user: User }>("/auth/login", data);
}

export async function getCaptcha() {
  return client.get<any, { captchaId: string; svg: string }>("/auth/captcha");
}

export async function getMe() {
  return client.get<any, User>("/auth/me");
}
