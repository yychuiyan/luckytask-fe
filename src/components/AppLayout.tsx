import type { LucideIcon } from "lucide-react";
import {
  ChevronDown,
  FolderKanban,
  GitBranch,
  LayoutDashboard,
  Lightbulb,
  ListChecks,
  LogOut,
  Menu,
  Settings,
  User,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../contexts/AuthContext";
import { useMenuConfig } from "../contexts/MenuContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { preloadPage } from "../lib/preload-pages";
import PageLoadingBar from "./PageLoadingBar";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

interface NavChild {
  label: string;
  path?: string;
  disabled?: boolean;
  children?: NavChild[];
}

interface NavItem {
  label: string;
  icon: LucideIcon;
  path?: string;
  children?: NavChild[];
}

const NAV_ITEMS: NavItem[] = [
  { path: "/", label: "工作台", icon: LayoutDashboard },
  {
    label: "待办管理",
    icon: ListChecks,
    children: [
      { label: "待办事项", path: "/todos/list" },
      { label: "待办看板", path: "/todos/board" },
      { label: "任务列表", path: "/todos/tasks" },
    ],
  },
  {
    label: "项目管理",
    icon: FolderKanban,
    children: [
      { label: "项目列表", path: "/projects" },
      { label: "迭代管理", path: "/projects/iterations" },
      { label: "需求管理", path: "/projects/requirements" },
      { label: "缺陷管理", path: "/projects/bugs" },
      { label: "项目看板", path: "/projects/board" },
    ],
  },
  { path: "/repos", label: "GitHub 仓库", icon: GitBranch },
  {
    label: "系统设置",
    icon: Settings,
    children: [
      { label: "菜单管理", path: "/admin/menus" },
      { label: "用户管理", path: "/admin/users" },
    ],
  },
];

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    new Set(["待办管理", "项目管理"]),
  );
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { config: menuConfig } = useMenuConfig();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const toggleGroup = (label: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(label)) {
        next.delete(label);
      } else {
        next.add(label);
      }
      return next;
    });
  };

  const isPathActive = (path: string) => {
    return location.pathname === path;
  };

  // 递归检查是否有子孙路径激活
  const hasActiveChild = (children: NavChild[]): boolean => {
    return children.some((c) => {
      if (c.path) return isPathActive(c.path);
      if (c.children) return hasActiveChild(c.children);
      return false;
    });
  };

  // 从菜单配置获取自定义名称（支持嵌套 children）
  const getLabel = (defaultLabel: string, configKey?: string) => {
    if (!menuConfig || !configKey) return defaultLabel;
    // 顶层菜单
    const item = menuConfig[configKey];
    if (item) return item.label || defaultLabel;
    // 待办管理 / 项目管理 子菜单
    for (const parent of ["todos", "projects"]) {
      const parentConfig = menuConfig[parent];
      if (parentConfig?.children) {
        const child = parentConfig.children[configKey];
        if (child?.label) return child.label;
      }
    }
    return defaultLabel;
  };

  // nav item → config key 映射
  const navKey = (item: NavItem) => {
    if (item.path === "/") return "dashboard";
    if (item.label === "待办管理") return "todos";
    if (item.label === "项目管理") return "projects";
    if (item.path === "/repos") return "repos";
    if (item.label === "系统设置") return "settings";
    return null;
  };

  // 子菜单 → config key 映射
  const childKey = (child: NavChild) => {
    if (child.path === "/todos/list") return "todos_list";
    if (child.path === "/todos/board") return "todos_board";
    if (child.path === "/todos/tasks") return "tasks";
    if (child.path === "/projects") return "projects_list";
    if (child.path === "/projects/iterations") return "iterations";
    if (child.path === "/projects/requirements") return "requirements";
    if (child.path === "/projects/bugs") return "bugs";
    if (child.path === "/projects/board") return "board";
    return null;
  };

  // 递归查找当前激活页面标题（使用自定义名称）
  const findActiveTitle = (items: NavItem[]): string => {
    for (const item of items) {
      if (item.path && isPathActive(item.path))
        return getLabel(item.label, navKey(item) || undefined);
      if (item.children) {
        for (const child of item.children) {
          if (child.path && isPathActive(child.path))
            return getLabel(child.label, childKey(child) || undefined);
          if (child.children) {
            for (const grandchild of child.children) {
              if (grandchild.path && isPathActive(grandchild.path)) return grandchild.label;
            }
          }
        }
      }
    }
    return "";
  };

  const currentPage = findActiveTitle(NAV_ITEMS);
  useDocumentTitle(currentPage);

  // 缓存过滤后的导航项，避免每次渲染重新计算
  const visibleNavItems = useMemo(
    () =>
      NAV_ITEMS.filter((item) => {
        if (item.label === "系统设置") return user?.role === "admin";
        if (menuConfig) {
          const key =
            item.path === "/"
              ? "dashboard"
              : item.path === "/todos"
                ? "todos"
                : item.path === "/tasks"
                  ? "tasks"
                  : item.label === "项目管理"
                    ? "projects"
                    : item.path === "/repos"
                      ? "repos"
                      : null;
          if (key && menuConfig[key]) return menuConfig[key].read !== false;
        }
        return true;
      }),
    [user?.role, menuConfig],
  );

  // 递归渲染子导航项
  const renderChildren = (children: NavChild[], depth: number) => {
    return children.map((child) => {
      // 子分组（有待办事项这样的嵌套分组）
      if (child.children) {
        const childActive = hasActiveChild(child.children);
        const isExpanded = expandedGroups.has(child.label);

        return (
          <div key={child.label}>
            <button
              onClick={() => toggleGroup(child.label)}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors cursor-pointer ${
                childActive && !isExpanded
                  ? "text-blue-300"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
              }`}
            >
              <span className="flex-1 text-left text-xs font-medium">
                {getLabel(child.label, childKey(child) || undefined)}
              </span>
              <ChevronDown
                size={12}
                className={`transition-transform ${isExpanded ? "rotate-180" : ""}`}
              />
            </button>
            {isExpanded && (
              <div className="ml-3 mt-0.5 space-y-0.5 border-l border-white/10 pl-3">
                {renderChildren(child.children, depth + 1)}
              </div>
            )}
          </div>
        );

        // 叶子节点（直接链接）
      }
      if (child.path) {
        const active = isPathActive(child.path);
        return (
          <button
            key={child.path}
            onMouseEnter={() => preloadPage(child.path!)}
            onClick={() => navigate(child.path!)}
            className={`flex w-full items-center rounded-lg px-3 py-2 text-sm transition-colors cursor-pointer ${
              active
                ? "bg-blue-600 text-white"
                : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
            }`}
          >
            {getLabel(child.label, childKey(child) || undefined)}
          </button>
        );
      }

      // 禁用的占位项
      if (child.disabled) {
        return (
          <div
            key={child.label}
            className="flex w-full items-center rounded-lg px-3 py-2 text-sm text-slate-500 cursor-not-allowed opacity-50"
            title="即将上线"
          >
            {getLabel(child.label, childKey(child) || undefined)}
          </div>
        );
      }
      return null;
    });
  };

  return (
    <div className="flex h-screen bg-zinc-100">
      <PageLoadingBar />
      {/* Sidebar */}
      <aside
        className={`flex flex-col bg-slate-900 text-white transition-all duration-200 shrink-0 ${
          collapsed ? "w-16" : "w-44 md:w-52 lg:w-56"
        }`}
      >
        {/* Logo */}
        <div className="flex h-16 items-center gap-2.5 border-b border-white/5 pl-5">
          {collapsed ? (
            <Lightbulb size={28} className="text-blue-400 shrink-0" />
          ) : (
            <>
              <Lightbulb size={24} className="text-blue-400 shrink-0" />
              <span className="font-semibold text-xl whitespace-nowrap">灵光任务</span>
            </>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1 p-3 overflow-auto">
          {visibleNavItems.map((item) => {
            // Group with children
            if (item.children) {
              const groupActive = hasActiveChild(item.children);
              const isExpanded = expandedGroups.has(item.label);

              return (
                <div key={item.label}>
                  <button
                    onClick={() => {
                      if (collapsed) {
                        setCollapsed(false);
                        setExpandedGroups(new Set([item.label]));
                      } else {
                        toggleGroup(item.label);
                      }
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors cursor-pointer ${
                      groupActive && !isExpanded
                        ? "bg-blue-600/30 text-blue-300"
                        : "text-slate-300 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    <item.icon size={20} />
                    {!collapsed && (
                      <>
                        <span className="flex-1 text-left">
                          {getLabel(item.label, navKey(item) || undefined)}
                        </span>
                        <ChevronDown
                          size={14}
                          className={`transition-transform ${isExpanded ? "rotate-180" : ""}`}
                        />
                      </>
                    )}
                  </button>

                  {!collapsed && isExpanded && (
                    <div className="ml-4 mt-0.5 space-y-0.5 border-l border-white/10 pl-3">
                      {renderChildren(item.children, 0)}
                    </div>
                  )}
                </div>
              );
            }

            // Single link
            const active = isPathActive(item.path!);
            return (
              <button
                key={item.path}
                onMouseEnter={() => preloadPage(item.path!)}
                onClick={() => navigate(item.path!)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors cursor-pointer ${
                  active
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-white/8 hover:text-white"
                }`}
              >
                <item.icon size={20} />
                {!collapsed && <span>{getLabel(item.label, navKey(item) || undefined)}</span>}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex h-16 items-center justify-between border-b bg-white px-6 shadow-sm">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setCollapsed(!collapsed)}>
              <Menu size={20} />
            </Button>
            <h1 className="text-lg font-semibold text-zinc-800">{currentPage}</h1>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 rounded-full hover:bg-zinc-100 p-1 pr-3 transition-colors cursor-pointer">
                <Avatar className="h-8 w-8 bg-blue-600">
                  <AvatarImage src="/avatar.webp" alt="用户头像" />
                  <AvatarFallback className="bg-blue-600 text-white text-sm font-medium">
                    {user?.username?.charAt(0)?.toUpperCase() || <User size={16} />}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm text-zinc-700">{user?.username}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                <LogOut size={16} className="mr-2" />
                退出登录
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
