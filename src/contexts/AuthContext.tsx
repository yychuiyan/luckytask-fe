import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";

import type { User } from "../api/auth";
import { getMe } from "../api/auth";

interface AuthState {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  setUser: () => {},
  logout: () => {},
});

/** 解码 JWT payload（仅客户端使用，不做签名验证） */
function decodeJwtPayload(token: string): { exp?: number } | null {
  try {
    const base64 = token.split(".")[1];
    if (!base64) return null;
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

/** 检查 token 是否已过期 */
function isTokenExpired(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return false;
  // 提前 30 秒视为过期，避免刚好在请求中过期
  return Date.now() >= (payload.exp - 30) * 1000;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem("user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");

    // 无 token 或 token 已过期 → 直接清空，不发起请求
    if (!token || isTokenExpired(token)) {
      if (token) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
      }
      setLoading(false);
      return;
    }

    // 有 token → 向服务端验证有效性
    getMe()
      .then((validUser) => {
        setUser(validUser);
        localStorage.setItem("user", JSON.stringify(validUser));
      })
      .catch((err) => {
        // 网络错误不清除 token，静默等待重试
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setUser(null);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  const value = useMemo(() => ({ user, loading, setUser, logout }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
