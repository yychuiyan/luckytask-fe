import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";

import type { MenuPerm } from "../api/admin";
import client from "../api/client";

interface MenuState {
  config: Record<string, MenuPerm> | null;
  refresh: () => void;
  updateConfig: (c: Record<string, MenuPerm>) => void;
}

const MenuContext = createContext<MenuState>({
  config: null,
  refresh: () => {},
  updateConfig: () => {},
});

export function MenuProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<Record<string, MenuPerm> | null>(null);

  const fetchConfig = useCallback(async () => {
    try {
      const data = await client.get<any, Record<string, MenuPerm>>("/menu-config/me");
      setConfig(data);
    } catch {
      setConfig(null);
    }
  }, []);

  // 组件挂载即请求菜单配置，与 AuthContext.getMe() 并行
  // MenuProvider 仅在 AuthGuard 验证通过后才渲染，此时 token 已就绪
  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  const refresh = useCallback(() => {
    fetchConfig();
  }, [fetchConfig]);

  return (
    <MenuContext.Provider value={{ config, refresh, updateConfig: setConfig }}>
      {children}
    </MenuContext.Provider>
  );
}

export function useMenuConfig() {
  return useContext(MenuContext);
}
