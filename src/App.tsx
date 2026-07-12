import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { MenuProvider } from './contexts/MenuContext';
import AppLayout from './components/AppLayout';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import TaskListPage from './pages/TaskListPage';
import TodoListPage from './pages/TodoListPage';
import ProjectListPage from './pages/ProjectListPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import IterationListPage from './pages/IterationListPage';
import RequirementListPage from './pages/RequirementListPage';
import BugListPage from './pages/BugListPage';
import BoardPage from './pages/BoardPage';
import ReposPage from './pages/ReposPage';
import CalendarPage from './pages/CalendarPage';
import NotesPage from './pages/NotesPage';
import AdminUsersPage from './pages/AdminUsersPage';
import AdminMenuPage from './pages/AdminMenuPage';
import type { ReactNode } from 'react';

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

      <Route path="/" element={<AuthGuard><AppLayout /></AuthGuard>}>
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
    <BrowserRouter>
      <AuthProvider>
        <MenuProvider>
          <AppRoutes />
        </MenuProvider>
        <Toaster position="top-center" richColors />
      </AuthProvider>
    </BrowserRouter>
  );
}
