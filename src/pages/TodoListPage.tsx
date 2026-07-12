import dayjs from "dayjs";
import { ArrowDown, ArrowUp, Clock, ListChecks, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";

import { getTasks, type TodoItem } from "../api/tasks";
import { createTodo, deleteTodo, getTodos, updateTodo } from "../api/todos";
import CellTooltip from "../components/CellTooltip";
import DatePicker from "../components/DatePicker";
import TodoBoardView from "../components/TodoBoardView";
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
import { PRIORITY_CONFIG, TODO_STATUS } from "../lib/constants";
import { computePeriod, getRemainingDays, isTodoOverdue } from "../lib/date-utils";

/** 计算剩余天数（用于排序） */
function remainingDays(todo: TodoItem): number {
  if (!todo.dueDate || todo.status === "done" || todo.status === "cancelled") return Infinity;
  return dayjs(todo.dueDate).diff(dayjs().startOf("day"), "day");
}

/** 状态优先级 */
const STATUS_ORDER: Record<string, number> = {
  pending: 0,
  in_progress: 1,
  done: 2,
  cancelled: 3,
};

function sortTodos(list: TodoItem[], by: string | null, dir: "asc" | "desc"): TodoItem[] {
  return [...list].sort((a, b) => {
    if (by === "startDate") {
      if (!a.startDate && !b.startDate) return 0;
      if (!a.startDate) return 1;
      if (!b.startDate) return -1;
      return dir === "asc"
        ? a.startDate.localeCompare(b.startDate)
        : b.startDate.localeCompare(a.startDate);
    }
    if (by === "dueDate") {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return dir === "asc"
        ? a.dueDate.localeCompare(b.dueDate)
        : b.dueDate.localeCompare(a.dueDate);
    }
    if (by === "remaining") {
      const ra = remainingDays(a);
      const rb = remainingDays(b);
      return dir === "asc" ? ra - rb : rb - ra;
    }
    // 默认：状态优先，同状态按截止日期升序
    const sa = STATUS_ORDER[a.status] ?? 4;
    const sb = STATUS_ORDER[b.status] ?? 4;
    if (sa !== sb) return sa - sb;
    if (!a.dueDate && !b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  });
}

const STATUS_FILTERS = [
  { key: "all", label: "全部" },
  { key: "pending", label: "待开始" },
  { key: "in_progress", label: "进行中" },
  { key: "done", label: "已完成" },
  { key: "cancelled", label: "已取消" },
  { key: "overdue", label: "已延期" },
] as const;

export default function TodoListPage() {
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState<"dueDate" | "startDate" | "remaining" | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const PAGE_SIZE = 15;

  // 筛选条件变化时重置页码
  useEffect(() => {
    setPage(1);
  }, [statusFilter]);
  const location = useLocation();
  const viewMode = location.pathname === "/todos/board" ? "board" : "list";
  const [taskOptions, setTaskOptions] = useState<{ label: string; value: string }[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [deletePopoverId, setDeletePopoverId] = useState<number | null>(null);
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    status: "pending",
    taskId: "",
    startDate: "",
    dueDate: "",
    remark: "",
  });

  const fetchTodos = useCallback(async () => {
    setLoading(true);
    try {
      // 已延期是前端计算状态，需要取全量再过滤
      if (statusFilter === "overdue") {
        const data = await getTodos({ pageSize: 9999 });
        const filtered = data.items.filter((t) => isTodoOverdue(t.dueDate, t.status));
        const sorted = sortTodos(filtered, sortBy, sortDir);
        // 前端分页
        const start = (page - 1) * PAGE_SIZE;
        setTodos(sorted.slice(start, start + PAGE_SIZE));
        setTotal(sorted.length);
      } else {
        const data = await getTodos({
          status: statusFilter !== "all" ? statusFilter : undefined,
          page,
          pageSize: PAGE_SIZE,
        });
        setTodos(sortTodos(data.items, sortBy, sortDir));
        setTotal(data.total);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page, sortBy, sortDir]);

  const handleSort = (by: typeof sortBy) => {
    if (sortBy === by) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(by);
      setSortDir("asc");
    }
  };

  const fetchTasks = useCallback(async () => {
    const tasks = await getTasks({ pageSize: 9999 });
    setTaskOptions([
      { label: "全部任务", value: "all" },
      ...tasks.items.map((t) => ({ label: t.title, value: String(t.id) })),
    ]);
  }, []);

  useEffect(() => {
    fetchTodos();
    fetchTasks();
  }, [fetchTodos]);

  const stats = {
    total: todos.length,
    pending: todos.filter((t) => t.status === "pending").length,
    inProgress: todos.filter((t) => t.status === "in_progress").length,
    done: todos.filter((t) => t.status === "done").length,
    cancelled: todos.filter((t) => t.status === "cancelled").length,
    overdue: todos.filter((t) => isTodoOverdue(t.dueDate, t.status)).length,
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === todos.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(todos.map((t) => t.id)));
    }
  };

  const batchDelete = async () => {
    if (selectedIds.size === 0) return;
    setBatchDeleteOpen(true);
  };

  const handleDelete = async (id: number) => {
    // 乐观删除：先从列表移除，失败时恢复
    const prevTodos = todos;
    setTodos((prev) => prev.filter((t) => t.id !== id));
    setSelectedIds((prev) => {
      const n = new Set(prev);
      n.delete(id);
      return n;
    });
    try {
      await deleteTodo(id);
      toast.success("删除成功");
    } catch {
      setTodos(prevTodos);
      fetchTodos();
      toast.error("删除失败");
    }
  };

  const quickStatusChange = async (todo: TodoItem, newStatus: string) => {
    // 乐观更新，避免列表抖动
    setTodos((prev) =>
      prev.map((t) => (t.id === todo.id ? { ...t, status: newStatus as TodoItem["status"] } : t)),
    );
    try {
      await updateTodo(todo.id, { status: newStatus as TodoItem["status"] });
    } catch {
      fetchTodos(); // 失败时回滚
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ title: "", status: "pending", taskId: "", startDate: "", dueDate: "", remark: "" });
    setDialogOpen(true);
  };

  const openEdit = (todo: TodoItem) => {
    setEditingId(todo.id);
    setForm({
      title: todo.title,
      status: todo.status,
      taskId: todo.taskId ? String(todo.taskId) : "",
      startDate: todo.startDate || "",
      dueDate: todo.dueDate || "",
      remark: todo.remark || "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) return;
    const payload = {
      title: form.title.trim(),
      status: form.status as TodoItem["status"],
      taskId: form.taskId ? Number(form.taskId) : undefined,
      startDate: form.startDate || null,
      dueDate: form.dueDate || null,
      remark: form.remark || null,
    };

    try {
      if (editingId) {
        await updateTodo(editingId, payload);
        toast.success("保存成功");
      } else {
        await createTodo(payload);
        toast.success("创建成功");
      }
      setDialogOpen(false);
      fetchTodos();
    } catch {
      toast.error("操作失败");
    }
  };

  const todoPeriod = computePeriod(form.startDate || null, form.dueDate || null);

  const renderRow = (todo: TodoItem, _index: number) => {
    void _index;
    const overdue = isTodoOverdue(todo.dueDate, todo.status);
    const period = computePeriod(todo.startDate || null, todo.dueDate || null);
    const remaining = getRemainingDays(todo.dueDate, todo.status);
    const task = todo.task;
    const priorityCfg = task?.priority ? PRIORITY_CONFIG[task.priority] : null;

    return (
      <TableRow
        key={todo.id}
        onDoubleClick={() => openEdit(todo)}
        className={`group transition-colors border-b border-zinc-50 dark:border-zinc-800 hover:bg-blue-50/30 dark:hover:bg-blue-950/10 cursor-pointer`}
      >
        {/* 复选框 */}
        <TableCell className="py-3 w-[20px]">
          <Checkbox
            checked={selectedIds.has(todo.id)}
            onCheckedChange={() => toggleSelect(todo.id)}
            className="shrink-0"
          />
        </TableCell>

        {/* 待办事项 */}
        <TableCell className="py-3 w-[120px]">
          <CellTooltip content={todo.title}>
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-100">
              {todo.title}
            </span>
          </CellTooltip>
        </TableCell>

        {/* 待办状态 */}
        <TableCell className="py-3 w-[72px]">
          <Select value={todo.status} onValueChange={(v) => quickStatusChange(todo, v)}>
            <SelectTrigger className="h-7 w-full border-0 bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-700/50 rounded px-1.5 -ml-1.5 p-0 focus:ring-0 text-[11px] font-medium whitespace-nowrap transition-colors text-left">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(TODO_STATUS).map(([k, v]) => (
                <SelectItem key={k} value={k} disabled={k === "overdue"}>
                  <span className="flex items-center gap-2 text-xs">
                    <span
                      className={`block h-2 w-2 rounded-full ${
                        k === "pending"
                          ? "bg-amber-500"
                          : k === "in_progress"
                            ? "bg-blue-500"
                            : k === "done"
                              ? "bg-emerald-500"
                              : k === "overdue"
                                ? "bg-red-500"
                                : "bg-zinc-400"
                      }`}
                    />
                    {v.label}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </TableCell>

        {/* 所属任务 */}
        <TableCell className="py-3 w-[70px]">
          <CellTooltip content={task?.title} className="text-xs text-zinc-500 dark:text-zinc-400">
            {task?.title || <span className="text-zinc-300 dark:text-zinc-600">—</span>}
          </CellTooltip>
        </TableCell>

        {/* 紧急程度 */}
        <TableCell className="py-3 w-[50px] group-hover:bg-white dark:group-hover:bg-zinc-900">
          {priorityCfg ? (
            <Badge
              className={`${priorityCfg.bg} ${priorityCfg.color} border-0 text-[11px] font-medium whitespace-nowrap`}
            >
              {priorityCfg.label}
            </Badge>
          ) : (
            <span className="text-[11px] text-zinc-300 dark:text-zinc-600">—</span>
          )}
        </TableCell>

        {/* 任务结束日期 */}
        <TableCell className="py-3 w-[80px] text-xs text-zinc-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
          {task?.endDate || <span className="text-zinc-300 dark:text-zinc-600">—</span>}
        </TableCell>

        {/* 开始日期 */}
        <TableCell className="py-3 w-[72px] text-xs text-zinc-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
          {todo.startDate || <span className="text-zinc-300 dark:text-zinc-600">—</span>}
        </TableCell>

        {/* 结束日期 */}
        <TableCell className="py-3 w-[72px] whitespace-nowrap">
          {todo.dueDate ? (
            <span
              className={`text-xs tabular-nums ${overdue ? "text-red-500 font-medium" : "text-zinc-600 dark:text-zinc-400"}`}
            >
              {todo.dueDate}
            </span>
          ) : (
            <span className="text-xs text-zinc-300 dark:text-zinc-600">—</span>
          )}
        </TableCell>

        {/* 待办周期 */}
        <TableCell className="py-3 w-[72px] whitespace-nowrap">
          {period ? (
            <span className={`text-xs font-medium tabular-nums ${period.color}`}>
              {period.text}
            </span>
          ) : (
            <span className="text-xs text-zinc-300 dark:text-zinc-600">—</span>
          )}
        </TableCell>

        {/* 剩余天数 */}
        <TableCell className="py-3 w-[64px] whitespace-nowrap">
          {remaining ? (
            <span
              className={`text-xs font-semibold tabular-nums ${remaining.overdue ? "text-red-500" : "text-zinc-600 dark:text-zinc-400"}`}
            >
              {remaining.text}
            </span>
          ) : (
            <span className="text-xs text-zinc-300 dark:text-zinc-600">—</span>
          )}
        </TableCell>

        {/* 备注 */}
        <TableCell className="py-3 w-[70px]">
          <CellTooltip content={todo.remark} className="text-xs text-zinc-400 dark:text-zinc-500">
            {todo.remark || <span className="text-zinc-300 dark:text-zinc-600">—</span>}
          </CellTooltip>
        </TableCell>

        {/* 操作 */}
        <TableCell className="py-3 w-10">
          <Popover
            open={deletePopoverId === todo.id}
            onOpenChange={(v) => setDeletePopoverId(v ? todo.id : null)}
          >
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-red-400 hover:text-red-600 transition-colors"
              >
                <Trash2 size={13} />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-3" align="end">
              <div className="text-sm mb-3 text-zinc-700 dark:text-zinc-300">确认删除此待办？</div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" size="sm" onClick={() => setDeletePopoverId(null)}>
                  取消
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    handleDelete(todo.id);
                    setDeletePopoverId(null);
                  }}
                >
                  删除
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </TableCell>
      </TableRow>
    );
  };

  const renderListContent = () => {
    if (loading && todos.length === 0) {
      return (
        <div className="flex items-center justify-center py-16">
          <div className="text-zinc-400 dark:text-zinc-500 animate-pulse text-sm">加载中...</div>
        </div>
      );
    }
    if (todos.length === 0 && !loading) {
      return (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-50 dark:bg-zinc-800 mb-3">
            <ListChecks size={28} className="text-zinc-300 dark:text-zinc-600" />
          </div>
          <p className="text-sm text-zinc-400 dark:text-zinc-500">暂无待办事项</p>
          <p className="text-xs text-zinc-300 dark:text-zinc-600 mt-1">
            {statusFilter !== "all" ? "试试切换筛选条件" : "点击快捷操作新建待办"}
          </p>
        </div>
      );
    }
    return (
      <>
        <div className="overflow-x-auto rounded-b-2xl">
          <Table className="min-w-[1100px] table-fixed">
            <TableHeader>
              <TableRow className="hover:bg-transparent border-b-2 border-zinc-200 dark:border-zinc-700 bg-zinc-50/80 dark:bg-zinc-800/80">
                <TableHead className="py-3 w-[20px]">
                  <Checkbox
                    checked={todos.length > 0 && selectedIds.size === todos.length}
                    onCheckedChange={toggleSelectAll}
                  />
                </TableHead>
                <TableHead className="w-[120px] py-3 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap uppercase tracking-wide">
                  待办名称
                </TableHead>
                <TableHead className="w-[72px] py-3 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap uppercase tracking-wide">
                  待办状态
                </TableHead>
                <TableHead className="w-[70px] py-3 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap uppercase tracking-wide">
                  所属任务
                </TableHead>
                <TableHead className="w-[50px] py-3 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap uppercase tracking-wide">
                  紧急程度
                </TableHead>
                <TableHead className="w-[80px] py-3 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap uppercase tracking-wide">
                  任务结束日期
                </TableHead>
                <TableHead className="w-[72px] py-3 whitespace-nowrap">
                  <button
                    onClick={() => handleSort("startDate")}
                    className="flex items-center gap-0.5 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide cursor-pointer hover:text-zinc-700 dark:hover:text-zinc-200"
                  >
                    开始日期
                    {sortBy === "startDate" &&
                      (sortDir === "asc" ? <ArrowUp size={10} /> : <ArrowDown size={10} />)}
                  </button>
                </TableHead>
                <TableHead className="w-[72px] py-3 whitespace-nowrap">
                  <button
                    onClick={() => handleSort("dueDate")}
                    className="flex items-center gap-0.5 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide cursor-pointer hover:text-zinc-700 dark:hover:text-zinc-200"
                  >
                    截止日期
                    {sortBy === "dueDate" &&
                      (sortDir === "asc" ? <ArrowUp size={10} /> : <ArrowDown size={10} />)}
                  </button>
                </TableHead>
                <TableHead className="w-[72px] py-3 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap uppercase tracking-wide">
                  待办周期
                </TableHead>
                <TableHead className="w-[64px] py-3 whitespace-nowrap">
                  <button
                    onClick={() => handleSort("remaining")}
                    className="flex items-center gap-0.5 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide cursor-pointer hover:text-zinc-700 dark:hover:text-zinc-200"
                  >
                    剩余天数
                    {sortBy === "remaining" &&
                      (sortDir === "asc" ? <ArrowUp size={10} /> : <ArrowDown size={10} />)}
                  </button>
                </TableHead>
                <TableHead className="w-[70px] py-3 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap uppercase tracking-wide">
                  备注
                </TableHead>
                <TableHead className="w-10 py-3" />
              </TableRow>
            </TableHeader>
            <TableBody>{todos.map((todo, i) => renderRow(todo, i))}</TableBody>
          </Table>
        </div>
        <div className="flex items-center justify-between px-5 py-3 border-t border-zinc-100 dark:border-zinc-700/40 text-xs text-zinc-400 dark:text-zinc-500 bg-zinc-50/50 dark:bg-zinc-800/30 rounded-b-2xl">
          <div className="flex items-center gap-3">
            <span>
              共 <span className="font-semibold text-zinc-600 dark:text-zinc-300">{total}</span> 项
            </span>
            <span className="text-zinc-200 dark:text-zinc-700">|</span>
            <span>待开始 {stats.pending}</span>
            <span className="text-zinc-200 dark:text-zinc-700">|</span>
            <span>进行中 {stats.inProgress}</span>
            <span className="text-zinc-200 dark:text-zinc-700">|</span>
            <span>已完成 {stats.done}</span>
            <span className="text-zinc-200 dark:text-zinc-700">|</span>
            <span>已取消 {stats.cancelled}</span>
            <span className="text-zinc-200 dark:text-zinc-700">|</span>
            <span className={stats.overdue > 0 ? "text-red-500 font-medium" : ""}>
              已延期 {stats.overdue}
            </span>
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
    );
  };

  return (
    <>
      <div className="space-y-6">
        {/* Title bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/50">
              <ListChecks size={18} className="text-blue-500" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-zinc-800 dark:text-zinc-200">
                {viewMode === "board" ? "待办看板" : "待办事项"}
              </h3>
              <p className="text-xs text-zinc-400 dark:text-zinc-500">{total} 项待办</p>
            </div>
          </div>
          {viewMode === "board" && (
            <Button onClick={openCreate} size="sm" className="gap-1.5 text-xs">
              <Plus size={14} />
              新建待办
            </Button>
          )}
        </div>

        {/* ====== Content Card ====== */}
        <div className="bg-white dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/60 dark:border-zinc-700/60 overflow-hidden shadow-sm">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-zinc-50 dark:border-zinc-800">
            <div className="flex flex-wrap items-center gap-3">
              {/* Segmented status filter — only in list view */}
              {viewMode === "list" && (
                <div className="flex rounded-lg border border-zinc-200 dark:border-zinc-700 p-0.5 bg-zinc-50 dark:bg-zinc-800">
                  {STATUS_FILTERS.map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setStatusFilter(f.key)}
                      className={`px-3 py-1.5 text-xs rounded-md transition-all font-medium cursor-pointer ${
                        statusFilter === f.key
                          ? "bg-white dark:bg-zinc-700 shadow-sm text-zinc-900 dark:text-zinc-100"
                          : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700/50"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}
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
              {viewMode === "list" && (
                <Button onClick={openCreate} size="sm" className="gap-1.5 text-xs">
                  <Plus size={14} />
                  新建待办
                </Button>
              )}
            </div>
          </div>

          {/* List View */}
          {viewMode === "list" && renderListContent()}

          {/* Board view */}
          {viewMode === "board" && (
            <TodoBoardView
              onStatusChange={quickStatusChange}
              onDoubleClick={openEdit}
              taskOptions={taskOptions}
            />
          )}
        </div>
      </div>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className="max-w-[95vw] sm:max-w-lg lg:max-w-xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] duration-300"
          onOpenAutoFocus={editingId ? (e) => e.preventDefault() : undefined}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-lg ${editingId ? "bg-amber-50 dark:bg-amber-950/50" : "bg-blue-50 dark:bg-blue-950/50"}`}
              >
                {editingId ? (
                  <Pencil size={14} className="text-amber-500" />
                ) : (
                  <Plus size={14} className="text-blue-500" />
                )}
              </div>
              {editingId ? "编辑待办" : "新建待办"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* 待办信息 */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                待办信息
              </Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="输入待办信息..."
                className="h-10 text-sm focus:ring-0"
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* 待办状态 */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  待办状态
                </Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger className="h-10 text-sm focus:ring-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">
                      <span className="flex items-center gap-2">
                        <span className="block h-2 w-2 rounded-full bg-amber-500" />
                        待开始
                      </span>
                    </SelectItem>
                    <SelectItem value="in_progress">
                      <span className="flex items-center gap-2">
                        <span className="block h-2 w-2 rounded-full bg-blue-500" />
                        进行中
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* 所属任务 */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  所属任务
                </Label>
                <Select value={form.taskId} onValueChange={(v) => setForm({ ...form, taskId: v })}>
                  <SelectTrigger className="h-10 text-sm focus:ring-0">
                    <SelectValue placeholder="不关联" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">不关联</SelectItem>
                    {taskOptions
                      .filter((o) => o.value !== "all")
                      .map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* 日期范围 */}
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
                    value={form.dueDate}
                    onChange={(v) => setForm({ ...form, dueDate: v })}
                    placeholder="截止日期"
                  />
                </div>
              </div>

              {/* 待办周期 */}
              {todoPeriod ? (
                <div className="flex items-center gap-2 pt-1">
                  <Clock size={13} className="text-zinc-400" />
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">待办周期：</span>
                  <span className={`text-xs font-semibold ${todoPeriod.color}`}>
                    {todoPeriod.text}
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
          <DialogFooter className="pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="text-sm">
              取消
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!form.title.trim()}
              className="text-sm gap-1.5"
            >
              {editingId ? (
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

      <ConfirmDialog
        open={batchDeleteOpen}
        onOpenChange={setBatchDeleteOpen}
        title="批量删除待办"
        description={`确定删除选中的 ${selectedIds.size} 项待办？`}
        onConfirm={async () => {
          await Promise.all(Array.from(selectedIds).map((id) => deleteTodo(id)));
          toast.success(`已删除 ${selectedIds.size} 项待办`);
          setSelectedIds(new Set());
          setBatchDeleteOpen(false);
          fetchTodos();
        }}
      />
    </>
  );
}
