import client from "./client";

export interface DashboardData {
  greeting: string;
  date: string;
  stats: {
    totalTasks: number;
    activeTasks: number;
    poolTasks: number;
    totalTodos: number;
    doneTodos: number;
    pendingTodos: number;
    overdueTodos: number;
  };
  projects: {
    total: number;
    active: number;
    list: {
      id: number;
      name: string;
      status: string;
      updatedAt: string;
    }[];
  };
  memos: {
    id: number;
    title: string;
    folder: string;
    updatedAt: string;
  }[];
  weekTodos: {
    id: number;
    title: string;
    status: string;
    dueDate: string;
  }[];
  activeTasks: {
    id: number;
    title: string;
    priority: string;
    progress: number;
    doneTodos: number;
    totalTodos: number;
    daysLeft: number | null;
    endDate: string | null;
  }[];
  todayTodos: {
    id: number;
    title: string;
    status: string;
    dueDate: string | null;
    startDate: string | null;
    taskTitle: string | null;
    isOverdue: boolean;
  }[];
  upcomingTodos: {
    id: number;
    title: string;
    status: string;
    dueDate: string | null;
    taskTitle: string | null;
  }[];
}

export function getDashboard() {
  return client.get<any, DashboardData>("/dashboard");
}
