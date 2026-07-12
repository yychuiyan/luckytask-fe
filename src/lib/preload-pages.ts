/**
 * 路径 → 页面 chunk 预加载函数
 * 侧边栏 hover 时提前加载，减少切换延迟
 */
const preloadMap: Record<string, () => void> = {
  "/": () => import("../pages/HomePage"),
  "/todos/tasks": () => import("../pages/TaskListPage"),
  "/todos/list": () => import("../pages/TodoListPage"),
  "/todos/board": () => import("../pages/TodoListPage"),
  "/projects": () => import("../pages/ProjectListPage"),
  "/projects/iterations": () => import("../pages/IterationListPage"),
  "/projects/requirements": () => import("../pages/RequirementListPage"),
  "/projects/bugs": () => import("../pages/BugListPage"),
  "/projects/board": () => import("../pages/BoardPage"),
  "/repos": () => import("../pages/ReposPage"),
  "/calendar": () => import("../pages/CalendarPage"),
  "/notes": () => import("../pages/NotesPage"),
  "/admin/users": () => import("../pages/AdminUsersPage"),
  "/admin/menus": () => import("../pages/AdminMenuPage"),
};

/** 预加载指定路径对应的页面 chunk */
export function preloadPage(path: string) {
  const fn = preloadMap[path];
  if (fn) fn();
}
