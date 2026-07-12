import { Check, Eye, Pencil, ShieldAlert, X } from "lucide-react";
import React, { useCallback, useEffect, useState } from "react";

import { getMenuConfig, type MenuConfig, type MenuPerm, saveMenuConfig } from "../api/admin";
import { Checkbox } from "../components/ui/checkbox";
import { Input } from "../components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { useAuth } from "../contexts/AuthContext";
import { useMenuConfig } from "../contexts/MenuContext";

const ROLES = ["admin", "user", "guest"] as const;
const ROLE_LABEL: Record<string, string> = { admin: "管理员", user: "普通用户", guest: "访客" };
const MENU_ORDER = ["dashboard", "todos", "projects", "repos", "settings"];
const TODO_SUB_ORDER = ["todos_list", "todos_board", "tasks"];
const PROJECT_SUB_ORDER = ["projects_list", "iterations", "requirements", "bugs", "board"];

const DEFAULT_LABELS: Record<string, string> = {
  dashboard: "工作台",
  todos: "待办管理",
  todos_list: "待办事项",
  todos_board: "待办看板",
  tasks: "任务列表",
  projects: "项目管理",
  projects_list: "项目列表",
  iterations: "迭代管理",
  requirements: "需求管理",
  bugs: "缺陷管理",
  board: "项目看板",
  repos: "GitHub 仓库",
  settings: "系统设置",
};

export default function AdminMenuPage() {
  const { user } = useAuth();
  const { updateConfig } = useMenuConfig();
  const [config, setConfig] = useState<MenuConfig>({});
  const [activeRole, setActiveRole] = useState("admin");
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const configRef = React.useRef<MenuConfig>({});
  const roleRef = React.useRef(user?.role || "admin");

  // 保持 ref 同步
  useEffect(() => {
    configRef.current = config;
  }, [config]);
  useEffect(() => {
    roleRef.current = user?.role || "admin";
  }, [user?.role]);

  // 自动保存（防抖 300ms）
  const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const doSave = () => {
    clearTimeout(saveTimer.current!);
    saveTimer.current = setTimeout(async () => {
      const cfg = configRef.current;
      const currentRole = roleRef.current;
      const errors: string[] = [];

      for (const role of ROLES) {
        if (!cfg[role]) continue;
        try {
          await saveMenuConfig(role, cfg[role]);
        } catch (err) {
          console.error(`保存角色 ${role} 的菜单配置失败:`, err);
          errors.push(role);
        }
      }

      // 无论如何都更新本地 context，保证当前页面即时生效
      try {
        updateConfig(cfg[currentRole] || {});
      } catch (err) {
        console.error("更新菜单 context 失败:", err);
      }

      if (errors.length > 0) {
        console.error(`以下角色保存失败: ${errors.join(", ")}，请检查后端服务`);
      }
    }, 300);
  };

  const fetchConfig = useCallback(async () => {
    try {
      setConfig(await getMenuConfig());
    } catch {
      /* */
    }
  }, []);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  // 配置变化时自动保存
  useEffect(() => {
    if (Object.keys(config).length > 0) doSave();
  }, [config]);

  const roleConfig = config[activeRole] || {};

  const getPerm = (key: string, childKey?: string): MenuPerm | null => {
    const targetKey = childKey || key;
    return roleConfig[targetKey] || null;
  };

  const setPerm = (key: string, childKey: string | null, patch: Partial<MenuPerm>) => {
    setConfig((prev) => {
      const rc = { ...(prev[activeRole] || {}) };
      const targetKey = childKey || key;
      rc[targetKey] = {
        ...(rc[targetKey] || { read: true, write: true, label: targetKey }),
        ...patch,
      };
      return { ...prev, [activeRole]: rc };
    });
  };

  const setLabel = (key: string, childKey: string | null, label: string) => {
    if (!label.trim()) return;
    setConfig((prev) => {
      const next = { ...prev };
      for (const role of ROLES) {
        const rc = { ...(next[role] || {}) };
        const targetKey = childKey || key;
        rc[targetKey] = { read: false, write: false, ...(rc[targetKey] || {}), label };
        next[role] = rc;
      }
      return next;
    });
  };

  if (user?.role !== "admin") {
    return (
      <div className="flex items-center justify-center py-20 text-zinc-400">
        <div className="text-center">
          <ShieldAlert size={48} className="mx-auto mb-3 text-zinc-300" />
          <p className="text-lg mb-1">需要管理员权限</p>
          <p className="text-sm">仅管理员可访问此页面</p>
        </div>
      </div>
    );
  }

  const getDisplayLabel = (key: string, childKey: string | null) => {
    const targetKey = childKey || key;
    for (const role of ROLES) {
      const rc = config[role] || {};
      const p = rc[targetKey];
      if (p?.label && p.label !== targetKey) return p.label;
    }
    return DEFAULT_LABELS[targetKey] || targetKey;
  };

  const menuItems: { key: string; childKey: string | null; depth: number }[] = [];
  for (const key of MENU_ORDER) {
    menuItems.push({ key, childKey: null, depth: 0 });
    if (key === "todos") {
      for (const sk of TODO_SUB_ORDER) {
        menuItems.push({ key: "todos", childKey: sk, depth: 1 });
      }
    }
    if (key === "projects") {
      for (const sk of PROJECT_SUB_ORDER) {
        menuItems.push({ key: "projects", childKey: sk, depth: 1 });
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <h2 className="text-lg font-semibold text-zinc-800">菜单权限管理</h2>
        <Select value={activeRole} onValueChange={setActiveRole}>
          <SelectTrigger className="w-28 h-8 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ROLES.map((r) => (
              <SelectItem key={r} value={r}>
                {ROLE_LABEL[r]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="bg-white rounded-xl border">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b bg-zinc-50 text-xs text-zinc-400">
          <span className="flex-1">菜单项</span>
          <span className="flex items-center gap-1 w-12 justify-center">
            <Eye size={10} />读
          </span>
          <span className="flex items-center gap-1 w-12 justify-center mr-1">
            <Pencil size={10} />写
          </span>
        </div>

        <div className="py-1">
          {menuItems.map((item) => {
            const displayLabel = getDisplayLabel(item.key, item.childKey);
            const isSettings = item.key === "settings" && !item.childKey;
            const locked = activeRole === "admin" && isSettings;
            const p = getPerm(item.key, item.childKey || undefined);
            const defVal = activeRole !== "guest";

            return (
              <div
                key={item.key + (item.childKey || "")}
                className="flex items-center gap-2 px-4 py-2.5 hover:bg-zinc-50 group"
              >
                {editingKey === item.key + (item.childKey || "") ? (
                  <div className="flex-1 flex items-center gap-1">
                    <Input
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          setLabel(item.key, item.childKey, editValue);
                          setEditingKey(null);
                        }
                        if (e.key === "Escape") setEditingKey(null);
                      }}
                      onBlur={() => {
                        setLabel(item.key, item.childKey, editValue);
                        setEditingKey(null);
                      }}
                      className="h-7 text-sm"
                    />
                    <button
                      onClick={() => {
                        setLabel(item.key, item.childKey, editValue);
                        setEditingKey(null);
                      }}
                      className="text-green-600 shrink-0"
                    >
                      <Check size={14} />
                    </button>
                    <button onClick={() => setEditingKey(null)} className="text-zinc-400 shrink-0">
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <span
                    className={`flex-1 text-sm select-none cursor-pointer ${item.depth > 0 ? "ml-5 text-zinc-600" : "font-medium text-zinc-800"}`}
                    onDoubleClick={() => {
                      setEditingKey(item.key + (item.childKey || ""));
                      setEditValue(displayLabel);
                    }}
                    title="双击修改名称"
                  >
                    {item.depth > 0 ? "└ " : ""}
                    {displayLabel}
                  </span>
                )}

                <div className="w-12 flex justify-center">
                  <Checkbox
                    checked={locked ? true : (p?.read ?? defVal)}
                    onCheckedChange={
                      locked ? undefined : (v) => setPerm(item.key, item.childKey, { read: !!v })
                    }
                    className="scale-90"
                    disabled={locked}
                  />
                </div>
                <div className="w-12 flex justify-center mr-1">
                  <Checkbox
                    checked={locked ? true : (p?.write ?? defVal)}
                    onCheckedChange={
                      locked ? undefined : (v) => setPerm(item.key, item.childKey, { write: !!v })
                    }
                    className="scale-90"
                    disabled={locked}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
