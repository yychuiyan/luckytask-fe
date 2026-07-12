import "dayjs/locale/zh-cn";

import dayjs from "dayjs";
import {
  ArrowRight,
  Calendar,
  CheckSquare,
  ChevronRight,
  Circle,
  FileText,
  Flame,
  FolderKanban,
  GitBranch,
  GitFork,
  ListTodo,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { type DashboardData, getDashboard } from "../api/dashboard";
import { getRepos, type Repo } from "../api/repos";
import { createTask } from "../api/tasks";
import { getTasks } from "../api/tasks";
import { createTodo, updateTodo } from "../api/todos";
import DatePicker from "../components/DatePicker";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Progress } from "../components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Textarea } from "../components/ui/textarea";
import { PRIORITY_CONFIG } from "../lib/constants";

dayjs.locale("zh-cn");

const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"];

export default function HomePage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [repos, setRepos] = useState<Repo[]>([]);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickType, setQuickType] = useState<"task" | "todo">("task");
  const [quickTitle, setQuickTitle] = useState("");
  const [quickStatus, setQuickStatus] = useState("");
  const [quickPriority, setQuickPriority] = useState("");
  const [quickStartDate, setQuickStartDate] = useState("");
  const [quickEndDate, setQuickEndDate] = useState("");
  const [quickRemark, setQuickRemark] = useState("");
  const [quickTaskId, setQuickTaskId] = useState("");
  const [taskOptions, setTaskOptions] = useState<{ label: string; value: string }[]>([]);
  const navigate = useNavigate();

  const fetchDashboard = useCallback(async () => {
    try {
      const d = await getDashboard();
      setData(d);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    getRepos(1, 5)
      .then((res) => setRepos(res.items))
      .catch(() => {});
  }, [fetchDashboard]);

  const handleQuickSubmit = async () => {
    if (!quickTitle.trim()) return;
    if (quickType === "task") {
      const payload: any = { title: quickTitle.trim() };
      if (quickStatus) payload.status = quickStatus;
      if (quickPriority) payload.priority = quickPriority;
      if (quickStartDate) payload.startDate = quickStartDate;
      if (quickEndDate) payload.endDate = quickEndDate;
      if (quickRemark) payload.remark = quickRemark;
      await createTask(payload);
    } else {
      const payload: any = { title: quickTitle.trim() };
      if (quickStatus) payload.status = quickStatus;
      if (quickTaskId) payload.taskId = Number(quickTaskId);
      if (quickStartDate) payload.startDate = quickStartDate;
      if (quickEndDate) payload.dueDate = quickEndDate;
      if (quickRemark) payload.remark = quickRemark;
      await createTodo(payload);
    }
    setQuickOpen(false);
    fetchDashboard();
  };

  const openQuickCreate = async (type: "task" | "todo") => {
    setQuickType(type);
    setQuickTitle("");
    setQuickStatus("");
    setQuickPriority("");
    setQuickStartDate("");
    setQuickEndDate("");
    setQuickRemark("");
    setQuickTaskId("");
    if (type === "todo" && taskOptions.length === 0) {
      try {
        const tasks = await getTasks({ pageSize: 9999 });
        setTaskOptions(tasks.items.map((t) => ({ label: t.title, value: String(t.id) })));
      } catch {
        /* */
      }
    }
    setQuickOpen(true);
  };

  const handleStatusChange = async (id: number, status: string) => {
    await updateTodo(id, { status: status as any });
    fetchDashboard();
  };

  const computePeriod = (startDate: string | null, endDate: string | null) => {
    if (!startDate || !endDate) return null;
    const totalDays = dayjs(endDate).diff(dayjs(startDate), "day") + 1;
    if (totalDays <= 0) return "异常";
    const years = Math.floor(totalDays / 365);
    const remainingAfterYears = totalDays % 365;
    const months = Math.floor(remainingAfterYears / 30);
    const days = remainingAfterYears % 30;
    const parts: string[] = [];
    if (years > 0) parts.push(`${years}年`);
    if (months > 0) parts.push(`${months}月`);
    if (days > 0) parts.push(`${days}天`);
    return parts.join("") || `${totalDays}天`;
  };

  // Build week calendar data (Monday-based)
  const weekDays = useMemo(() => {
    const today = dayjs();
    const dayOfWeek = today.day(); // 0=Sun
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const startOfWeek = today.add(mondayOffset, "day").startOf("day");
    return Array.from({ length: 7 }, (_, i) => {
      const d = startOfWeek.add(i, "day");
      const dateStr = d.format("YYYY-MM-DD");
      const todos = data?.weekTodos?.filter((t) => t.dueDate === dateStr) || [];
      return {
        date: dateStr,
        dayNum: d.date(),
        weekday: WEEKDAYS[i],
        isToday: d.isSame(today, "day"),
        isWeekend: i >= 5,
        todoCount: todos.length,
        hasOverdue: todos.some((t) => t.status !== "done"),
      };
    });
  }, [data?.weekTodos]);

  // Loading skeleton
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-zinc-200 dark:bg-zinc-700" />
          <div className="space-y-2">
            <div className="h-7 w-48 rounded-lg bg-zinc-200 dark:bg-zinc-700" />
            <div className="h-4 w-32 rounded bg-zinc-100 dark:bg-zinc-800" />
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-zinc-100 dark:bg-zinc-800" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-80 rounded-2xl bg-zinc-100 dark:bg-zinc-800" />
            <div className="h-80 rounded-2xl bg-zinc-100 dark:bg-zinc-800" />
          </div>
          <div className="h-96 rounded-2xl bg-zinc-100 dark:bg-zinc-800" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center space-y-3">
          <div className="text-4xl">😵</div>
          <p className="text-zinc-500 dark:text-zinc-400">加载失败，请刷新重试</p>
        </div>
      </div>
    );
  }

  const todoCompletionRate =
    data.stats.totalTodos > 0
      ? Math.round((data.stats.doneTodos / data.stats.totalTodos) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* ====== Header: Greeting + Date ====== */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/20">
            <Sparkles size={22} className="text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {data.greeting}
              {data.stats.overdueTodos > 0 && (
                <span className="ml-2 text-sm font-normal text-amber-500">
                  {data.stats.overdueTodos} 项已延期
                </span>
              )}
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
              {dayjs(data.date).format("YYYY年M月D日 dddd")}
            </p>
          </div>
        </div>
      </div>

      {/* ====== Stats Cards ====== */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Active Tasks */}
        <button
          onClick={() => navigate("/todos/tasks")}
          className="group relative overflow-hidden rounded-2xl bg-white dark:bg-zinc-800/60 border border-zinc-200/60 dark:border-zinc-700/60 p-5 text-left transition-all hover:shadow-lg hover:border-blue-200 dark:hover:border-blue-800 hover:-translate-y-0.5"
        >
          <div className="absolute top-0 right-0 w-20 h-20 -mr-6 -mt-6 rounded-full bg-blue-50 dark:bg-blue-950/30 opacity-50 group-hover:scale-150 transition-transform duration-500" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/50">
                <Target size={16} className="text-blue-500" />
              </div>
              <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                进行中任务
              </span>
            </div>
            <div className="text-3xl font-bold text-zinc-900 dark:text-zinc-100">
              {data.stats.activeTasks}
            </div>
            <div className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
              共 {data.stats.totalTasks} 个任务
            </div>
          </div>
        </button>

        {/* Todo Completion */}
        <button
          onClick={() => navigate("/todos/list")}
          className="group relative overflow-hidden rounded-2xl bg-white dark:bg-zinc-800/60 border border-zinc-200/60 dark:border-zinc-700/60 p-5 text-left transition-all hover:shadow-lg hover:border-emerald-200 dark:hover:border-emerald-800 hover:-translate-y-0.5"
        >
          <div className="absolute top-0 right-0 w-20 h-20 -mr-6 -mt-6 rounded-full bg-emerald-50 dark:bg-emerald-950/30 opacity-50 group-hover:scale-150 transition-transform duration-500" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/50">
                <TrendingUp size={16} className="text-emerald-500" />
              </div>
              <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                待办完成率
              </span>
            </div>
            <div className="text-3xl font-bold text-zinc-900 dark:text-zinc-100">
              {todoCompletionRate}%
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              <Progress value={todoCompletionRate} className="h-1.5 w-20 [&>div]:bg-emerald-500" />
              <span className="text-xs text-zinc-400 dark:text-zinc-500">
                {data.stats.doneTodos}/{data.stats.totalTodos}
              </span>
            </div>
          </div>
        </button>

        {/* Overdue */}
        <button
          onClick={() => navigate("/todos/list")}
          className="group relative overflow-hidden rounded-2xl bg-white dark:bg-zinc-800/60 border border-zinc-200/60 dark:border-zinc-700/60 p-5 text-left transition-all hover:shadow-lg hover:border-red-200 dark:hover:border-red-800 hover:-translate-y-0.5"
        >
          <div className="absolute top-0 right-0 w-20 h-20 -mr-6 -mt-6 rounded-full bg-red-50 dark:bg-red-950/30 opacity-50 group-hover:scale-150 transition-transform duration-500" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/50">
                <Flame size={16} className="text-red-500" />
              </div>
              <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                已逾期
              </span>
            </div>
            <div
              className={`text-3xl font-bold ${data.stats.overdueTodos > 0 ? "text-red-500" : "text-zinc-900 dark:text-zinc-100"}`}
            >
              {data.stats.overdueTodos}
            </div>
            <div className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
              {data.stats.overdueTodos > 0 ? "需要关注" : "一切正常"}
            </div>
          </div>
        </button>

        {/* Active Projects */}
        <button
          onClick={() => navigate("/projects")}
          className="group relative overflow-hidden rounded-2xl bg-white dark:bg-zinc-800/60 border border-zinc-200/60 dark:border-zinc-700/60 p-5 text-left transition-all hover:shadow-lg hover:border-violet-200 dark:hover:border-violet-800 hover:-translate-y-0.5"
        >
          <div className="absolute top-0 right-0 w-20 h-20 -mr-6 -mt-6 rounded-full bg-violet-50 dark:bg-violet-950/30 opacity-50 group-hover:scale-150 transition-transform duration-500" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 dark:bg-violet-950/50">
                <FolderKanban size={16} className="text-violet-500" />
              </div>
              <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                活跃项目
              </span>
            </div>
            <div className="text-3xl font-bold text-zinc-900 dark:text-zinc-100">
              {data.projects.active}
            </div>
            <div className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
              共 {data.projects.total} 个项目
            </div>
          </div>
        </button>
      </div>

      {/* ====== Main Content: Two Columns ====== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ====== Left Column (2/3) ====== */}
        <div className="lg:col-span-2 space-y-6">
          {/* Today's Todos */}
          <div className="bg-white dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/60 dark:border-zinc-700/60">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 dark:border-zinc-700/40">
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/50">
                  <ListTodo size={15} className="text-blue-500" />
                </div>
                <h3 className="font-semibold text-zinc-800 dark:text-zinc-200">今日待办</h3>
                <Badge className="bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400 border-0 text-xs font-medium">
                  {data.todayTodos.filter((t) => t.status === "in_progress").length}
                </Badge>
              </div>
              <button
                onClick={() => navigate("/todos/list")}
                className="flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-blue-500 transition-colors"
              >
                查看全部 <ChevronRight size={14} />
              </button>
            </div>

            {data.todayTodos.length === 0 ? (
              <div className="py-10 text-center">
                <Sparkles size={24} className="mx-auto mb-2 text-zinc-300 dark:text-zinc-600" />
                <p className="text-xs text-zinc-400 dark:text-zinc-500">今天没有待办</p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-50 dark:divide-zinc-700/30">
                {data.todayTodos
                  .filter((t) => t.status === "in_progress")
                  .slice(0, 5)
                  .map((todo) => {
                    const period = computePeriod(todo.startDate, todo.dueDate);
                    return (
                      <div
                        key={todo.id}
                        className={`flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40 ${
                          todo.status === "done" ? "opacity-50" : ""
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 ${
                            todo.status === "done"
                              ? "bg-emerald-400"
                              : todo.isOverdue
                                ? "bg-red-400"
                                : todo.status === "in_progress"
                                  ? "bg-blue-400"
                                  : "bg-zinc-300"
                          }`}
                        />
                        <span className="text-sm text-zinc-800 dark:text-zinc-200 truncate flex-1 min-w-0">
                          {todo.title}
                        </span>
                        <Select
                          value={todo.status}
                          onValueChange={(v) => handleStatusChange(todo.id, v)}
                        >
                          <SelectTrigger className="h-6 w-auto border-0 bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-700/50 rounded px-1 p-0 focus:ring-0 text-[11px] whitespace-nowrap shrink-0">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">待开始</SelectItem>
                            <SelectItem value="in_progress">进行中</SelectItem>
                            <SelectItem value="done">已完成</SelectItem>
                            <SelectItem value="cancelled">已取消</SelectItem>
                          </SelectContent>
                        </Select>
                        <span className="text-xs text-zinc-400 dark:text-zinc-500 shrink-0 w-16 text-right">
                          {period || "—"}
                        </span>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Active Tasks */}
          <div className="bg-white dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/60 dark:border-zinc-700/60 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 dark:border-zinc-700/40">
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/50">
                  <CheckSquare size={15} className="text-indigo-500" />
                </div>
                <h3 className="font-semibold text-zinc-800 dark:text-zinc-200">进行中任务</h3>
                <Badge className="bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400 border-0 text-xs font-medium">
                  {data.activeTasks.length}
                </Badge>
              </div>
              <button
                onClick={() => navigate("/todos/tasks")}
                className="flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-indigo-500 transition-colors"
              >
                查看全部 <ChevronRight size={14} />
              </button>
            </div>

            {data.activeTasks.length === 0 ? (
              <div className="py-12 text-center">
                <div className="flex justify-center mb-3">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-50 dark:bg-zinc-800">
                    <Target size={28} className="text-zinc-300 dark:text-zinc-600" />
                  </div>
                </div>
                <p className="text-sm text-zinc-400 dark:text-zinc-500">暂无进行中的任务</p>
                <button
                  onClick={() => navigate("/todos/tasks")}
                  className="text-xs text-indigo-500 hover:text-indigo-600 font-medium mt-2 inline-block"
                >
                  + 新建任务
                </button>
              </div>
            ) : (
              <div className="divide-y divide-zinc-50 dark:divide-zinc-700/30 max-h-[420px] overflow-auto">
                {data.activeTasks.map((task) => {
                  const priorityInfo = task.priority ? PRIORITY_CONFIG[task.priority] : null;
                  const isOverdue = task.daysLeft !== null && task.daysLeft < 0;

                  return (
                    <button
                      key={task.id}
                      onClick={() => navigate("/todos/tasks")}
                      className="w-full text-left py-3.5 px-6 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors group"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200 truncate">
                              {task.title}
                            </span>
                            {priorityInfo && (
                              <span
                                className={`text-xs px-1.5 py-0.5 rounded font-medium ${priorityInfo.color} ${priorityInfo.bg} whitespace-nowrap`}
                              >
                                {priorityInfo.label}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-2">
                            <Progress
                              value={task.progress}
                              className="h-1.5 flex-1 max-w-[200px]"
                            />
                            <span className="text-xs text-zinc-400 dark:text-zinc-500 whitespace-nowrap tabular-nums">
                              {task.doneTodos}/{task.totalTodos}
                            </span>
                          </div>
                        </div>
                        <div className="text-right whitespace-nowrap">
                          {task.endDate && (
                            <div
                              className={`text-xs font-medium ${isOverdue ? "text-red-500" : "text-zinc-400 dark:text-zinc-500"}`}
                            >
                              {isOverdue
                                ? `逾期${Math.abs(task.daysLeft!)}天`
                                : `剩${task.daysLeft}天`}
                            </div>
                          )}
                          {task.endDate && (
                            <div className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">
                              {task.endDate}
                            </div>
                          )}
                        </div>
                        <ChevronRight
                          size={14}
                          className="text-zinc-300 dark:text-zinc-600 mt-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ====== Right Column (1/3) ====== */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="bg-white dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/60 dark:border-zinc-700/60 p-5">
            <h4 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-3">
              快捷操作
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs justify-start"
                onClick={() => openQuickCreate("task")}
              >
                <Plus size={14} />
                新建任务
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs justify-start"
                onClick={() => openQuickCreate("todo")}
              >
                <Plus size={14} />
                新建待办
              </Button>
            </div>
          </div>
          {/* Mini Week Calendar */}
          <div className="bg-white dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/60 dark:border-zinc-700/60 p-5">
            <div className="flex items-center gap-2 mb-4">
              <Calendar size={16} className="text-zinc-400" />
              <h4 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">本周</h4>
              <span className="text-xs text-zinc-400 ml-auto">{dayjs().format("M月")}</span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {weekDays.map((d) => (
                <div key={d.date} className="text-center">
                  <span
                    className={`text-[10px] font-medium ${d.isWeekend ? "text-zinc-300 dark:text-zinc-600" : "text-zinc-400 dark:text-zinc-500"}`}
                  >
                    {d.weekday}
                  </span>
                  <div
                    className={`relative mt-1 mx-auto flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors ${
                      d.isToday
                        ? "bg-blue-600 text-white shadow-md shadow-blue-500/30"
                        : d.isWeekend
                          ? "text-zinc-300 dark:text-zinc-600"
                          : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700/50"
                    }`}
                  >
                    {d.dayNum}
                    {d.todoCount > 0 && (
                      <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 flex gap-0.5">
                        {d.todoCount <= 3 ? (
                          Array.from({ length: d.todoCount }, (_, i) => (
                            <span
                              key={i}
                              className={`block h-1 w-1 rounded-full ${d.hasOverdue ? "bg-red-400" : "bg-blue-400"}`}
                            />
                          ))
                        ) : (
                          <span
                            className={`text-[8px] font-bold ${d.hasOverdue ? "text-red-400" : "text-blue-400"}`}
                          >
                            {d.todoCount}
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Today's upcoming */}
            {(() => {
              const todayStr = dayjs().format("YYYY-MM-DD");
              const todayWeekTodos = data.weekTodos?.filter((t) => t.dueDate === todayStr) || [];
              const nextTodos = data.upcomingTodos?.slice(0, 3) || [];
              if (todayWeekTodos.length === 0 && nextTodos.length === 0) return null;
              return (
                <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-700/40">
                  {todayWeekTodos.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-medium text-zinc-400 uppercase tracking-wider">
                        今天截止
                      </span>
                      {todayWeekTodos.map((t) => (
                        <div key={t.id} className="flex items-center gap-2 text-sm">
                          <Circle
                            size={6}
                            className={`shrink-0 ${t.status === "done" ? "text-emerald-400" : "text-amber-400"}`}
                            fill="currentColor"
                          />
                          <span
                            className={`text-xs truncate ${t.status === "done" ? "text-zinc-400 line-through" : "text-zinc-700 dark:text-zinc-300"}`}
                          >
                            {t.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {nextTodos.length > 0 && (
                    <div className={`space-y-1.5 ${todayWeekTodos.length > 0 ? "mt-3" : ""}`}>
                      <span className="text-[10px] font-medium text-zinc-400 uppercase tracking-wider">
                        即将到来
                      </span>
                      {nextTodos.map((t) => (
                        <div key={t.id} className="flex items-center gap-2 text-sm">
                          <Circle
                            size={6}
                            className="text-zinc-300 dark:text-zinc-600 shrink-0"
                            fill="currentColor"
                          />
                          <span className="text-xs text-zinc-600 dark:text-zinc-400 truncate">
                            {t.title}
                          </span>
                          {t.dueDate && (
                            <span className="text-[10px] text-zinc-400 ml-auto shrink-0">
                              {t.dueDate.slice(5)}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Recent Projects */}
          {data.projects.list.length > 0 && (
            <div className="bg-white dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/60 dark:border-zinc-700/60 p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FolderKanban size={16} className="text-violet-400" />
                  <h4 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    活跃项目
                  </h4>
                </div>
                <button
                  onClick={() => navigate("/projects")}
                  className="text-xs text-zinc-400 hover:text-violet-500 transition-colors"
                >
                  全部 <ArrowRight size={12} className="inline" />
                </button>
              </div>
              <div className="space-y-1">
                {data.projects.list.slice(0, 4).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => navigate(`/projects/${p.id}`)}
                    className="w-full flex items-center gap-2.5 py-2 px-2 rounded-lg text-left hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors group"
                  >
                    <div className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-50 dark:bg-violet-950/50 text-[10px] font-bold text-violet-500 shrink-0">
                      {p.name.charAt(0)}
                    </div>
                    <span className="text-sm text-zinc-700 dark:text-zinc-300 truncate flex-1">
                      {p.name}
                    </span>
                    <ChevronRight
                      size={12}
                      className="text-zinc-300 dark:text-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Recent Memos */}
          {data.memos.length > 0 && (
            <div className="bg-white dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/60 dark:border-zinc-700/60 p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FileText size={16} className="text-emerald-400" />
                  <h4 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    最近笔记
                  </h4>
                </div>
              </div>
              <div className="space-y-1">
                {data.memos.slice(0, 4).map((m) => (
                  <div key={m.id} className="flex items-center gap-2.5 py-2 px-2 rounded-lg">
                    <div className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-[10px] font-bold text-emerald-500 shrink-0">
                      {m.folder === "技术方案"
                        ? "技"
                        : m.folder === "日报周报"
                          ? "报"
                          : m.folder === "会议记录"
                            ? "会"
                            : m.folder === "代码片段"
                              ? "码"
                              : "笔"}
                    </div>
                    <span className="text-sm text-zinc-600 dark:text-zinc-400 truncate flex-1">
                      {m.title}
                    </span>
                    <span className="text-[10px] text-zinc-400 shrink-0">
                      {dayjs(m.updatedAt).format("MM-DD")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* GitHub Repos */}
          <div className="bg-white dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/60 dark:border-zinc-700/60 p-5">
            <div className="flex items-center gap-2 mb-3">
              <GitBranch size={16} className="text-zinc-400" />
              <h4 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                GitHub 仓库
              </h4>
              {repos.length > 0 && (
                <Badge className="text-[10px] bg-zinc-100 text-zinc-500 border-0 ml-auto">
                  {repos.length}
                </Badge>
              )}
            </div>
            {repos.length === 0 ? (
              <div className="text-center py-3">
                <p className="text-xs text-zinc-400 dark:text-zinc-500 mb-3">尚未绑定仓库</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => navigate("/repos")}
                >
                  <Plus size={13} className="mr-1.5" />
                  绑定仓库
                </Button>
              </div>
            ) : (
              <>
                <div className="space-y-2 mb-3">
                  {repos.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400"
                    >
                      <GitFork size={12} className="text-zinc-300 shrink-0" />
                      <span className="truncate">
                        {r.owner}/{r.repo}
                      </span>
                    </div>
                  ))}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => navigate("/repos")}
                >
                  <GitBranch size={13} className="mr-1.5" />
                  管理仓库
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
      {/* Quick Create Dialog */}
      <Dialog open={quickOpen} onOpenChange={setQuickOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-lg lg:max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50">
                <Plus size={14} className="text-blue-500" />
              </div>
              {quickType === "task" ? "新建任务" : "新建待办"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* 描述 */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                {quickType === "task" ? "任务描述" : "待办信息"}
              </Label>
              <Input
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder={quickType === "task" ? "输入任务描述..." : "输入待办信息..."}
                className="h-10 text-sm"
                autoFocus
                onKeyDown={(e) => e.key === "Enter" && handleQuickSubmit()}
              />
            </div>

            {/* 状态 + 优先级/所属任务 */}
            {quickType === "task" ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    状态
                  </Label>
                  <Select value={quickStatus} onValueChange={setQuickStatus}>
                    <SelectTrigger className="h-10 text-sm">
                      <SelectValue placeholder="选择状态" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pool">任务池</SelectItem>
                      <SelectItem value="in_progress">进行中</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    优先级
                  </Label>
                  <Select value={quickPriority} onValueChange={setQuickPriority}>
                    <SelectTrigger className="h-10 text-sm">
                      <SelectValue placeholder="选择优先级" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="urgent_important">重要紧急</SelectItem>
                      <SelectItem value="not_urgent_important">重要不紧急</SelectItem>
                      <SelectItem value="urgent_not_important">紧急不重要</SelectItem>
                      <SelectItem value="not_urgent_not_important">不重要不紧急</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    待办状态
                  </Label>
                  <Select value={quickStatus} onValueChange={setQuickStatus}>
                    <SelectTrigger className="h-10 text-sm">
                      <SelectValue placeholder="选择状态" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">待开始</SelectItem>
                      <SelectItem value="in_progress">进行中</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    所属任务
                  </Label>
                  <Select value={quickTaskId} onValueChange={setQuickTaskId}>
                    <SelectTrigger className="h-10 text-sm">
                      <SelectValue placeholder="不关联" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">不关联</SelectItem>
                      {taskOptions.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* 时间范围 */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                时间范围
              </Label>
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <DatePicker
                    value={quickStartDate}
                    onChange={setQuickStartDate}
                    placeholder="开始日期"
                  />
                </div>
                <span className="shrink-0 text-zinc-300 dark:text-zinc-600 text-sm font-medium">
                  至
                </span>
                <div className="flex-1 min-w-0">
                  <DatePicker
                    value={quickEndDate}
                    onChange={setQuickEndDate}
                    placeholder="截止日期"
                  />
                </div>
              </div>
            </div>

            {/* 备注 */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">备注</Label>
              <Textarea
                value={quickRemark}
                onChange={(e) => setQuickRemark(e.target.value)}
                placeholder="备注信息（可选）..."
                className="text-sm min-h-20 resize-none"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setQuickOpen(false)} className="text-sm">
              取消
            </Button>
            <Button
              onClick={handleQuickSubmit}
              disabled={!quickTitle.trim()}
              className="text-sm gap-1.5"
            >
              <Plus size={15} />
              创建
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
