import dayjs from "dayjs";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle,
  Clock,
  Eye,
  Flame,
  Inbox,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Target,
  Trash2,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import {
  createTask,
  deleteTask,
  getTask,
  getTasks,
  type Task,
  type TaskQuery,
  updateTask,
} from "../api/tasks";
import CellTooltip from "../components/CellTooltip";
import DatePicker from "../components/DatePicker";
import TaskDetailSheet from "../components/TaskDetailSheet";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Checkbox } from "../components/ui/checkbox";
import { ConfirmDialog } from "../components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "../components/ui/popover";
import { Progress } from "../components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { Textarea } from "../components/ui/textarea";

const PRIORITY_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  urgent_important: {
    color: "text-red-700 dark:text-red-400",
    bg: "bg-red-100 dark:bg-red-950/30",
    label: "重要紧急",
  },
  not_urgent_important: {
    color: "text-orange-700 dark:text-orange-400",
    bg: "bg-orange-100 dark:bg-orange-950/30",
    label: "重要不紧急",
  },
  urgent_not_important: {
    color: "text-yellow-700 dark:text-yellow-400",
    bg: "bg-yellow-100 dark:bg-yellow-950/30",
    label: "紧急不重要",
  },
  not_urgent_not_important: {
    color: "text-zinc-600 dark:text-zinc-400",
    bg: "bg-zinc-100 dark:bg-zinc-800",
    label: "不重要不紧急",
  },
};

const TASK_STATUS: Record<string, { label: string; icon: React.ReactNode }> = {
  pool: { label: "任务池", icon: <Inbox size={14} /> },
  in_progress: { label: "进行中", icon: <RefreshCw size={14} /> },
  done: { label: "已完成", icon: <CheckCircle size={14} /> },
  closed: { label: "已关闭", icon: <XCircle size={14} /> },
};

const STATUS_FILTERS = [
  { key: "all", label: "全部" },
  { key: "pool", label: "任务池" },
  { key: "in_progress", label: "进行中" },
  { key: "done", label: "已完成" },
  { key: "closed", label: "已关闭" },
] as const;

const STAT_CARDS = [
  {
    key: "total",
    label: "全部任务",
    icon: Target,
    color: "text-zinc-500",
    bg: "bg-zinc-50 dark:bg-zinc-800",
  },
  {
    key: "pool",
    label: "任务池",
    icon: Inbox,
    color: "text-zinc-500",
    bg: "bg-zinc-50 dark:bg-zinc-800",
  },
  {
    key: "inProgress",
    label: "进行中",
    icon: RefreshCw,
    color: "text-blue-500",
    bg: "bg-blue-50 dark:bg-blue-950/50",
  },
  {
    key: "done",
    label: "已完成",
    icon: CheckCircle,
    color: "text-emerald-500",
    bg: "bg-emerald-50 dark:bg-emerald-950/50",
  },
  {
    key: "closed",
    label: "已关闭",
    icon: XCircle,
    color: "text-zinc-400",
    bg: "bg-zinc-50 dark:bg-zinc-800",
  },
  {
    key: "urgent",
    label: "重要紧急",
    icon: Flame,
    color: "text-red-500",
    bg: "bg-red-50 dark:bg-red-950/50",
  },
] as const;

function computePeriod(
  startDate: string | null,
  endDate: string | null,
): { text: string; color: string } | null {
  if (!startDate || !endDate) return null;
  const start = dayjs(startDate);
  const end = dayjs(endDate);
  const totalDays = end.diff(start, "day") + 1;
  if (totalDays <= 0) return { text: "异常", color: "text-red-500" };
  const years = Math.floor(totalDays / 365);
  const remainingAfterYears = totalDays % 365;
  const months = Math.floor(remainingAfterYears / 30);
  const days = remainingAfterYears % 30;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years}年`);
  if (months > 0) parts.push(`${months}月`);
  if (days > 0) parts.push(`${days}天`);
  return { text: parts.join("") || `${totalDays}天`, color: "text-zinc-500 dark:text-zinc-400" };
}

function isOverdue(endDate: string | null, status: string): boolean {
  if (!endDate) return false;
  if (status === "done" || status === "closed") return false;
  return dayjs(endDate).isBefore(dayjs().startOf("day"));
}

export default function TaskListPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [deletePopoverId, setDeletePopoverId] = useState<number | null>(null);
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    status: "",
    priority: "",
    cycle: "once",
    startDate: "",
    endDate: "",
    remark: "",
  });

  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState<"startDate" | "endDate" | "cycle" | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const PAGE_SIZE = 15;

  /** 任务状态排序优先级 */
  const STATUS_ORDER: Record<string, number> = {
    pool: 0,
    in_progress: 1,
    done: 2,
    closed: 3,
  };

  function sortTasks(list: Task[], by: typeof sortBy, dir: typeof sortDir): Task[] {
    return [...list].sort((a, b) => {
      if (by === "startDate") {
        if (!a.startDate && !b.startDate) return 0;
        if (!a.startDate) return 1;
        if (!b.startDate) return -1;
        return dir === "asc"
          ? a.startDate.localeCompare(b.startDate)
          : b.startDate.localeCompare(a.startDate);
      }
      if (by === "endDate") {
        if (!a.endDate && !b.endDate) return 0;
        if (!a.endDate) return 1;
        if (!b.endDate) return -1;
        return dir === "asc"
          ? a.endDate.localeCompare(b.endDate)
          : b.endDate.localeCompare(a.endDate);
      }
      if (by === "cycle") {
        const order = ["once", "daily", "weekly", "monthly", "yearly"];
        const ia = order.indexOf(a.cycle);
        const ib = order.indexOf(b.cycle);
        return dir === "asc" ? ia - ib : ib - ia;
      }
      // 默认：状态排序 pool → in_progress → done → closed，同状态按截止日期降序
      const sa = STATUS_ORDER[a.status] ?? 4;
      const sb = STATUS_ORDER[b.status] ?? 4;
      if (sa !== sb) return sa - sb;
      if (!a.endDate && !b.endDate) return 0;
      if (!a.endDate) return 1;
      if (!b.endDate) return -1;
      return b.endDate.localeCompare(a.endDate);
    });
  }

  const handleSort = (by: typeof sortBy) => {
    if (sortBy === by) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(by);
      setSortDir("asc");
    }
  };

  // 筛选条件变化时重置页码
  useEffect(() => {
    setPage(1);
  }, [statusFilter, priorityFilter, keyword]);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const query: TaskQuery = { page, pageSize: PAGE_SIZE };
      if (statusFilter !== "all") query.status = statusFilter;
      if (priorityFilter !== "all") query.priority = priorityFilter;
      if (keyword) query.keyword = keyword;
      const data = await getTasks(query);
      setTasks(sortTasks(data.items, sortBy, sortDir));
      setTotal(data.total);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, keyword, page, sortBy, sortDir]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const stats = {
    total,
    pool: tasks.filter((t) => t.status === "pool").length,
    inProgress: tasks.filter((t) => t.status === "in_progress").length,
    done: tasks.filter((t) => t.status === "done").length,
    closed: tasks.filter((t) => t.status === "closed").length,
    urgent: tasks.filter((t) => t.priority === "urgent_important").length,
  };

  const getStatValue = (key: string) => {
    const m: Record<string, number> = {
      total: stats.total,
      pool: stats.pool,
      inProgress: stats.inProgress,
      done: stats.done,
      closed: stats.closed,
      urgent: stats.urgent,
    };
    return m[key] ?? 0;
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const toggleSelectAll = () => {
    setSelectedIds((prev) =>
      prev.size === tasks.length ? new Set() : new Set(tasks.map((t) => t.id)),
    );
  };

  const batchDelete = async () => {
    if (selectedIds.size === 0) return;
    setBatchDeleteOpen(true);
  };

  const resetForm = (task?: Task) => {
    setForm({
      title: task?.title || "",
      status: task?.status || "",
      priority: task?.priority || "",
      cycle: task?.cycle || "once",
      startDate: task?.startDate || "",
      endDate: task?.endDate || "",
      remark: task?.remark || "",
    });
  };

  const openCreate = () => {
    setEditingTask(null);
    resetForm();
    setDialogOpen(true);
  };
  const openEdit = async (task: Task) => {
    const full = await getTask(task.id);
    setEditingTask(full);
    resetForm(full);
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    const payload = { ...form } as any;
    try {
      if (editingTask) {
        await updateTask(editingTask.id, payload);
        toast.success("保存成功");
      } else {
        await createTask(payload);
        toast.success("创建成功");
      }
      setDialogOpen(false);
      fetchTasks();
    } catch {
      toast.error("操作失败");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteTask(id);
      toast.success("删除成功");
    } catch {
      toast.error("删除失败");
      return;
    }
    setSelectedIds((prev) => {
      const n = new Set(prev);
      n.delete(id);
      return n;
    });
    fetchTasks();
  };

  const quickStatusChange = async (task: Task, newStatus: string) => {
    // 乐观更新，避免列表抖动
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: newStatus as Task["status"] } : t)),
    );
    try {
      await updateTask(task.id, { status: newStatus as any });
    } catch {
      fetchTasks(); // 失败时回滚
    }
  };

  const openDetail = (task: Task) => {
    setSelectedTask(task);
    setSheetOpen(true);
  };
  const handleSheetClose = (changed?: boolean) => {
    setSheetOpen(false);
    setSelectedTask(null);
    if (changed) fetchTasks();
  };

  // 任务周期：截止日期 - 开始日期
  const taskPeriod = (() => {
    if (!form.startDate || !form.endDate) return null;
    const start = dayjs(form.startDate);
    const end = dayjs(form.endDate);
    const totalDays = end.diff(start, "day") + 1;
    if (totalDays <= 0) return { text: "日期异常", color: "text-red-500" };
    const years = Math.floor(totalDays / 365);
    const months = Math.floor((totalDays % 365) / 30);
    const days = (totalDays % 365) % 30;
    const parts: string[] = [];
    if (years > 0) parts.push(`${years}年`);
    if (months > 0) parts.push(`${months}月`);
    if (days > 0) parts.push(`${days}天`);
    return { text: parts.join("") || `${totalDays}天`, color: "text-zinc-600 dark:text-zinc-400" };
  })();

  const renderTaskRow = (task: Task, _isInactive: boolean) => {
    const overdue = isOverdue(task.endDate, task.status);
    const priorityCfg = PRIORITY_CONFIG[task.priority];
    const period = computePeriod(task.startDate, task.endDate);

    return (
      <TableRow
        key={task.id}
        onDoubleClick={() => openEdit(task)}
        className={`group transition-colors border-b border-zinc-50 dark:border-zinc-800 hover:bg-blue-50/30 dark:hover:bg-blue-950/10 cursor-pointer`}
      >
        {/* 复选框 */}
        <TableCell className="py-3 w-10">
          <Checkbox
            checked={selectedIds.has(task.id)}
            onCheckedChange={() => toggleSelect(task.id)}
          />
        </TableCell>

        {/* 任务描述 */}
        <TableCell className="py-3 w-[120px] text-left">
          <CellTooltip content={task.title}>
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-100">
              {task.title}
            </span>
          </CellTooltip>
        </TableCell>

        {/* 任务状态 */}
        <TableCell className="py-3 w-[88px]">
          <Select value={task.status} onValueChange={(v) => quickStatusChange(task, v)}>
            <SelectTrigger className="h-7 border-0 bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-700/50 rounded px-1.5 -ml-1.5 p-0 focus:ring-0 text-[11px] font-medium whitespace-nowrap transition-colors">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(TASK_STATUS).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  <span className="flex items-center gap-2 text-xs">
                    {v.icon}
                    {v.label}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </TableCell>

        {/* 紧急程度 */}
        <TableCell className="py-3 w-[72px]">
          {priorityCfg ? (
            <Badge
              className={`${priorityCfg.bg} ${priorityCfg.color} border-0 text-[11px] font-medium whitespace-nowrap`}
            >
              {priorityCfg.label}
            </Badge>
          ) : (
            <span className="text-xs text-zinc-300 dark:text-zinc-600">—</span>
          )}
        </TableCell>

        {/* 开始日期 */}
        <TableCell className="py-3 w-[80px] text-xs text-zinc-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
          {task.startDate || <span className="text-zinc-300 dark:text-zinc-600">—</span>}
        </TableCell>

        {/* 截止日期 */}
        <TableCell className="py-3 w-[80px] whitespace-nowrap">
          {task.endDate ? (
            <span
              className={`text-xs tabular-nums ${overdue ? "text-red-500 font-medium" : "text-zinc-600 dark:text-zinc-400"}`}
            >
              {task.endDate}
            </span>
          ) : (
            <span className="text-xs text-zinc-300 dark:text-zinc-600">—</span>
          )}
        </TableCell>

        {/* 任务周期 */}
        <TableCell className="py-3 w-[72px] whitespace-nowrap">
          {period ? (
            <span className={`text-xs font-medium tabular-nums ${period.color}`}>
              {period.text}
            </span>
          ) : (
            <span className="text-xs text-zinc-300 dark:text-zinc-600">—</span>
          )}
        </TableCell>

        {/* 待办数量 */}
        <TableCell className="py-3 w-[64px] text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
          {task.stats ? (
            <span>
              {task.stats.doneTodos}/{task.stats.totalTodos}
            </span>
          ) : (
            <span className="text-zinc-300 dark:text-zinc-600">—</span>
          )}
        </TableCell>

        {/* 完成进度 */}
        <TableCell className="py-3 w-28">
          <div className="flex items-center justify-center gap-2">
            <Progress value={task.stats?.progress ?? 0} className="h-1.5 w-16" />
            <span className="text-xs text-zinc-400 dark:text-zinc-500 font-medium tabular-nums whitespace-nowrap">
              {task.stats?.progress ?? 0}%
            </span>
          </div>
        </TableCell>

        {/* 备注 */}
        <TableCell className="py-3 w-[70px]">
          <CellTooltip content={task.remark} className="text-xs text-zinc-400 dark:text-zinc-500">
            {task.remark || <span className="text-zinc-300 dark:text-zinc-600">—</span>}
          </CellTooltip>
        </TableCell>

        {/* 操作 */}
        <TableCell className="py-3 w-24" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => openDetail(task)}
            >
              <Eye size={13} className="text-zinc-400" />
            </Button>
            <Popover
              open={deletePopoverId === task.id}
              onOpenChange={(v) => setDeletePopoverId(v ? task.id : null)}
            >
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-red-400 hover:text-red-600"
                >
                  <Trash2 size={13} />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-3" align="end">
                <div className="text-sm mb-3 text-zinc-700 dark:text-zinc-300">
                  确定删除此任务？关联的待办也会被删除。
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" size="sm" onClick={() => setDeletePopoverId(null)}>
                    取消
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      handleDelete(task.id);
                      setDeletePopoverId(null);
                    }}
                  >
                    删除
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <div className="space-y-6">
      {/* ====== Stats Cards ====== */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {STAT_CARDS.map((card) => {
          const value = getStatValue(card.key);
          const isUrgent = card.key === "urgent" && value > 0;

          return (
            <div
              key={card.key}
              className={`group relative overflow-hidden rounded-2xl border p-4 transition-all hover:shadow-lg hover:-translate-y-0.5 ${
                isUrgent
                  ? "border-red-200 dark:border-red-800 bg-red-50/50 dark:bg-red-950/20"
                  : "border-zinc-200/60 dark:border-zinc-700/60 bg-white dark:bg-zinc-800/60"
              }`}
            >
              <div
                className={`absolute top-0 right-0 w-16 h-16 -mr-5 -mt-5 rounded-full opacity-40 group-hover:scale-150 transition-transform duration-500 ${
                  isUrgent ? "bg-red-100 dark:bg-red-900/30" : "bg-zinc-50 dark:bg-zinc-700/30"
                }`}
              />
              <div className="relative">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${card.bg}`}>
                    <card.icon size={14} className={card.color} />
                  </div>
                </div>
                <div
                  className={`text-2xl font-bold tabular-nums ${isUrgent ? "text-red-500" : "text-zinc-900 dark:text-zinc-100"}`}
                >
                  {value}
                </div>
                <div className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5 font-medium">
                  {card.label}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ====== Table Area ====== */}
      <div className="bg-white dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/60 dark:border-zinc-700/60 overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-zinc-100 dark:border-zinc-700/40">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
              />
              <Input
                placeholder="搜索任务..."
                value={keyword}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setKeyword(e.target.value)}
                onKeyDown={(e: React.KeyboardEvent) => e.key === "Enter" && fetchTasks()}
                className="pl-8 w-48 h-9 text-xs focus-visible:ring-0"
              />
            </div>
            <div className="flex rounded-lg border border-zinc-200 dark:border-zinc-700 p-0.5 bg-zinc-50 dark:bg-zinc-800">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setStatusFilter(f.key)}
                  className={`px-3 py-1.5 text-xs rounded-md transition-all font-medium ${
                    statusFilter === f.key
                      ? "bg-white dark:bg-zinc-700 shadow-sm text-zinc-900 dark:text-zinc-100"
                      : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700/50 cursor-pointer"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-32 h-9 text-xs focus:ring-0">
                <SelectValue placeholder="优先级" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部优先级</SelectItem>
                {Object.entries(PRIORITY_CONFIG).map(([k, v]) => (
                  <SelectItem key={k} value={k}>
                    {v.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={fetchTasks}>
              <RotateCcw size={14} className="text-zinc-400" />
            </Button>
          </div>
          <div className="flex items-center gap-2">
            {selectedIds.size > 0 && (
              <Button
                onClick={batchDelete}
                size="sm"
                variant="destructive"
                className="gap-1.5 text-xs"
              >
                <Trash2 size={14} />
                删除选中 ({selectedIds.size})
              </Button>
            )}
            <Button onClick={openCreate} size="sm" className="gap-1.5 text-xs">
              <Plus size={14} />
              新建任务
            </Button>
          </div>
        </div>

        {loading && tasks.length === 0 ? (
          <div className="flex items-center justify-center py-16">
            <div className="text-zinc-400 dark:text-zinc-500 animate-pulse text-sm">加载中...</div>
          </div>
        ) : tasks.length === 0 && !loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-50 dark:bg-zinc-800 mb-3">
              <Target size={28} className="text-zinc-300 dark:text-zinc-600" />
            </div>
            <p className="text-sm text-zinc-400 dark:text-zinc-500">暂无任务</p>
            <p className="text-xs text-zinc-300 dark:text-zinc-600 mt-1">点击"新建任务"开始吧</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table className="min-w-[1200px] table-fixed">
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-b-2 border-zinc-200 dark:border-zinc-700 bg-zinc-50/80 dark:bg-zinc-800/80">
                    <TableHead className="w-10 py-3">
                      <Checkbox
                        checked={tasks.length > 0 && selectedIds.size === tasks.length}
                        onCheckedChange={toggleSelectAll}
                      />
                    </TableHead>
                    <TableHead className="w-[120px] py-3 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap uppercase tracking-wide">
                      任务描述
                    </TableHead>
                    <TableHead className="w-[88px] py-3 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap uppercase tracking-wide">
                      任务状态
                    </TableHead>
                    <TableHead className="w-[72px] py-3 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap uppercase tracking-wide">
                      紧急程度
                    </TableHead>
                    <TableHead className="w-20 py-3 whitespace-nowrap">
                      <button
                        onClick={() => handleSort("startDate")}
                        className="flex items-center gap-0.5 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide cursor-pointer hover:text-zinc-700 dark:hover:text-zinc-200"
                      >
                        开始日期
                        {sortBy === "startDate" &&
                          (sortDir === "asc" ? <ArrowUp size={10} /> : <ArrowDown size={10} />)}
                      </button>
                    </TableHead>
                    <TableHead className="w-20 py-3 whitespace-nowrap">
                      <button
                        onClick={() => handleSort("endDate")}
                        className="flex items-center gap-0.5 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide cursor-pointer hover:text-zinc-700 dark:hover:text-zinc-200"
                      >
                        截止日期
                        {sortBy === "endDate" &&
                          (sortDir === "asc" ? <ArrowUp size={10} /> : <ArrowDown size={10} />)}
                      </button>
                    </TableHead>
                    <TableHead className="w-[72px] py-3 whitespace-nowrap">
                      <button
                        onClick={() => handleSort("cycle")}
                        className="flex items-center gap-0.5 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide cursor-pointer hover:text-zinc-700 dark:hover:text-zinc-200"
                      >
                        任务周期
                        {sortBy === "cycle" &&
                          (sortDir === "asc" ? <ArrowUp size={10} /> : <ArrowDown size={10} />)}
                      </button>
                    </TableHead>
                    <TableHead className="w-16 py-3 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap uppercase tracking-wide">
                      待办数量
                    </TableHead>
                    <TableHead className="w-28 py-3 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap uppercase tracking-wide">
                      完成进度
                    </TableHead>
                    <TableHead className="w-[70px] py-3 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap uppercase tracking-wide">
                      备注
                    </TableHead>
                    <TableHead className="w-24 py-3" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tasks.map((t) => renderTaskRow(t, t.status === "done" || t.status === "closed"))}
                </TableBody>
              </Table>
            </div>

            {/* Bottom stats bar */}
            <div className="flex items-center justify-between px-5 py-3 border-t border-zinc-100 dark:border-zinc-700/40 text-xs text-zinc-400 dark:text-zinc-500 bg-zinc-50/50 dark:bg-zinc-800/30">
              <div className="flex items-center gap-3">
                <span>
                  共{" "}
                  <span className="font-semibold text-zinc-600 dark:text-zinc-300">
                    {stats.total}
                  </span>{" "}
                  项
                </span>
                <span className="text-zinc-200 dark:text-zinc-700">|</span>
                <span>任务池 {stats.pool}</span>
                <span className="text-zinc-200 dark:text-zinc-700">|</span>
                <span>进行中 {stats.inProgress}</span>
                <span className="text-zinc-200 dark:text-zinc-700">|</span>
                <span>已完成 {stats.done}</span>
                {stats.urgent > 0 && (
                  <>
                    <span className="text-zinc-200 dark:text-zinc-700">|</span>
                    <span className="text-red-500 font-medium">重要紧急 {stats.urgent}</span>
                  </>
                )}
              </div>
              {/* 分页控件 */}
              {total > PAGE_SIZE && (
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    上一页
                  </Button>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400 px-1">
                    {page} / {Math.ceil(total / PAGE_SIZE)}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    disabled={page >= Math.ceil(total / PAGE_SIZE)}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    下一页
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className="max-w-[95vw] sm:max-w-lg lg:max-w-xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] duration-300"
          onOpenAutoFocus={editingTask ? (e) => e.preventDefault() : undefined}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-lg ${editingTask ? "bg-amber-50 dark:bg-amber-950/50" : "bg-indigo-50 dark:bg-indigo-950/50"}`}
              >
                {editingTask ? (
                  <Pencil size={14} className="text-amber-500" />
                ) : (
                  <Plus size={14} className="text-indigo-500" />
                )}
              </div>
              {editingTask ? "编辑任务" : "新建任务"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* 任务描述 */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                任务描述
              </Label>
              <Input
                value={form.title}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setForm({ ...form, title: e.target.value })
                }
                placeholder="输入任务描述..."
                className="h-10 text-sm focus:ring-0"
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* 状态 */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  任务状态
                </Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger className="h-10 text-sm focus:ring-0">
                    <SelectValue placeholder="选择状态" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(TASK_STATUS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        <span className="flex items-center gap-2 text-xs">
                          {v.icon}
                          {v.label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {/* 优先级 */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  紧急程度
                </Label>
                <Select
                  value={form.priority}
                  onValueChange={(v) => setForm({ ...form, priority: v })}
                >
                  <SelectTrigger className="h-10 text-sm focus:ring-0">
                    <SelectValue placeholder="选择优先级" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(PRIORITY_CONFIG).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        <span className="flex items-center gap-2 text-xs">
                          <span
                            className={`inline-block h-2 w-2 rounded-full ${v.bg} border border-current opacity-60 shrink-0`}
                          />
                          {v.label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* 时间范围 */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                时间范围
              </Label>
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <DatePicker
                    value={form.startDate}
                    onChange={(v) => setForm({ ...form, startDate: v })}
                    placeholder="开始日期"
                  />
                </div>
                <span className="shrink-0 text-zinc-300 dark:text-zinc-600 text-sm font-medium">
                  至
                </span>
                <div className="flex-1 min-w-0">
                  <DatePicker
                    value={form.endDate}
                    onChange={(v) => setForm({ ...form, endDate: v })}
                    placeholder="截止日期"
                  />
                </div>
              </div>
              {/* 任务周期 */}
              {taskPeriod ? (
                <div className="flex items-center gap-2 pt-1">
                  <Clock size={13} className="text-zinc-400" />
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">任务周期：</span>
                  <span className={`text-xs font-semibold ${taskPeriod.color}`}>
                    {taskPeriod.text}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 pt-1">
                  <Clock size={13} className="text-zinc-300 dark:text-zinc-600" />
                  <span className="text-xs text-zinc-300 dark:text-zinc-600">
                    填写时间范围后自动计算周期
                  </span>
                </div>
              )}
            </div>

            {/* 备注 */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">备注</Label>
              <Textarea
                value={form.remark}
                onChange={(e) => setForm({ ...form, remark: e.target.value })}
                placeholder="备注信息（可选）..."
                className="text-sm min-h-20 resize-none focus:ring-0"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="text-sm">
              取消
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!form.title.trim()}
              className="text-sm gap-1.5"
            >
              {editingTask ? (
                <>
                  <Pencil size={14} />
                  保存
                </>
              ) : (
                <>
                  <Plus size={15} />
                  创建
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <TaskDetailSheet task={selectedTask!} open={sheetOpen} onClose={handleSheetClose} />

      <ConfirmDialog
        open={batchDeleteOpen}
        onOpenChange={setBatchDeleteOpen}
        title="批量删除任务"
        description={`确定删除选中的 ${selectedIds.size} 项任务？关联的待办事项也会被一并删除。`}
        onConfirm={async () => {
          await Promise.all(Array.from(selectedIds).map((id) => deleteTask(id)));
          toast.success(`已删除 ${selectedIds.size} 项任务`);
          setSelectedIds(new Set());
          setBatchDeleteOpen(false);
          fetchTasks();
        }}
      />
    </div>
  );
}
