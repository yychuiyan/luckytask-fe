import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";

import type { MenuPerm } from "../api/admin";
import client from "../api/client";
import { useAuth } from "./AuthContext";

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
  const { user } = useAuth();
  const [config, setConfig] = useState<Record<string, MenuPerm> | null>(null);

  const fetchConfig = useCallback(async () => {
    if (!user) return;
    try {
      const data = await client.get<any, Record<string, MenuPerm>>("/menu-config/me");
      setConfig(data);
    } catch {
      setConfig(null);
    }
  }, [user]);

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
