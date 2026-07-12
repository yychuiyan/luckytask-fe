import axios from "axios";
import { toast } from "sonner";

import { getErrorMessage } from "./errorMessages";

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api/v1",
  timeout: 10000,
});

client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

client.interceptors.response.use(
  (res) => {
    const method = res.config.method?.toLowerCase();
    const url = res.config.url || "";

    // 跳过 GET 请求和认证相关接口
    if (method === "get" || url.includes("/auth/")) return res.data;

    return res.data;
  },
  (error) => {
    // 请求被取消（AbortController）不显示错误提示
    if (error.code === "ERR_CANCELED" || error.name === "CanceledError") {
      return Promise.reject(error);
    }

    const status = error.response?.status || 0;
    const serverMsg = error.response?.data?.message;
    const msg = getErrorMessage(status, serverMsg);

    if (status === 401) {
      // 在登录页的 401 显示后端返回的具体错误（验证码错误等）
      if (window.location.pathname !== "/login") {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        toast.error(msg);
        window.location.href = "/login";
      } else {
        toast.error(msg);
      }
    } else {
      toast.error(msg);
    }
    return Promise.reject(error);
  },
);

/** 后端统一分页响应格式 */
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export default client;
