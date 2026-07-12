import { lazy, type ReactNode, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";

import AppLayout from "./components/AppLayout";
import ErrorBoundary from "./components/ErrorBoundary";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { MenuProvider } from "./contexts/MenuContext";
import LoginPage from "./pages/LoginPage";

const HomePage = lazy(() => import("./pages/HomePage"));
const TaskListPage = lazy(() => import("./pages/TaskListPage"));
const TodoListPage = lazy(() => import("./pages/TodoListPage"));
const ProjectListPage = lazy(() => import("./pages/ProjectListPage"));
const ProjectDetailPage = lazy(() => import("./pages/ProjectDetailPage"));
const IterationListPage = lazy(() => import("./pages/IterationListPage"));
const RequirementListPage = lazy(() => import("./pages/RequirementListPage"));
const BugListPage = lazy(() => import("./pages/BugListPage"));
const BoardPage = lazy(() => import("./pages/BoardPage"));
const ReposPage = lazy(() => import("./pages/ReposPage"));
const CalendarPage = lazy(() => import("./pages/CalendarPage"));
const NotesPage = lazy(() => import("./pages/NotesPage"));
const AdminUsersPage = lazy(() => import("./pages/AdminUsersPage"));
const AdminMenuPage = lazy(() => import("./pages/AdminMenuPage"));

function AuthGuard({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  if (loading) return null;

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />

      <Route
        path="/"
        element={
          <AuthGuard>
            <AppLayout />
          </AuthGuard>
        }
      >
        <Route index element={<HomePage />} />
        {/* 待办管理 */}
        <Route path="todos/list" element={<TodoListPage />} />
        <Route path="todos/board" element={<TodoListPage />} />
        <Route path="todos/tasks" element={<TaskListPage />} />
        {/* 项目管理 */}
        <Route path="projects" element={<ProjectListPage />} />
        <Route path="projects/:id" element={<ProjectDetailPage />} />
        <Route path="projects/iterations" element={<IterationListPage />} />
        <Route path="projects/requirements" element={<RequirementListPage />} />
        <Route path="projects/bugs" element={<BugListPage />} />
        <Route path="projects/board" element={<BoardPage />} />
        {/* 其他 */}
        <Route path="repos" element={<ReposPage />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="notes" element={<NotesPage />} />
        <Route path="admin/users" element={<AdminUsersPage />} />
        <Route path="admin/menus" element={<AdminMenuPage />} />
        {/* 兼容旧路由 */}
        <Route path="todos" element={<Navigate to="/todos/list" replace />} />
        <Route path="tasks" element={<Navigate to="/todos/tasks" replace />} />
        <Route path="iterations" element={<Navigate to="/projects/iterations" replace />} />
        <Route path="requirements" element={<Navigate to="/projects/requirements" replace />} />
        <Route path="bugs" element={<Navigate to="/projects/bugs" replace />} />
        <Route path="board" element={<Navigate to="/projects/board" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <MenuProvider>
            <Suspense
              fallback={
                <div className="flex h-screen items-center justify-center">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-300 border-t-blue-600" />
                </div>
              }
            >
              <AppRoutes />
            </Suspense>
          </MenuProvider>
          <Toaster position="top-center" richColors />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
