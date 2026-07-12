import dayjs from "dayjs";
import { AlertTriangle, Clock, GripVertical, Plus, Settings2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import type { TodoItem } from "../api/tasks";
import { getTasks } from "../api/tasks";
import { getTodos } from "../api/todos";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

const TODO_STATUS: Record<string, { label: string; dot: string; bg: string }> = {
  pending: { label: "待开始", dot: "bg-amber-500", bg: "bg-zinc-50 dark:bg-zinc-800" },
  in_progress: { label: "进行中", dot: "bg-blue-500", bg: "bg-blue-50/30 dark:bg-blue-950/10" },
  done: { label: "已完成", dot: "bg-emerald-500", bg: "bg-emerald-50/30 dark:bg-emerald-950/10" },
  cancelled: { label: "已取消", dot: "bg-zinc-400", bg: "bg-zinc-50 dark:bg-zinc-800" },
};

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

type GroupKey = "status" | "task" | "priority";

const GROUP_OPTIONS = [
  { key: "status" as const, label: "按状态" },
  { key: "priority" as const, label: "按紧急程度" },
];

const STATUS_OPTIONS = [
  { key: "all", label: "全部状态" },
  { key: "pending", label: "待开始" },
  { key: "in_progress", label: "进行中" },
  { key: "done", label: "已完成" },
  { key: "cancelled", label: "已取消" },
  { key: "overdue", label: "已延期" },
];

interface CardConfig {
  showPriority: boolean;
  showDueDate: boolean;
  showTask: boolean;
  showOverdue: boolean;
}

interface Props {
  onStatusChange: (todo: TodoItem, newStatus: string) => void;
  onDoubleClick: (todo: TodoItem) => void;
  /** 由父组件传入的任务选项列表，避免重复请求 */
  taskOptions?: { label: string; value: string }[];
}

function isOverdue(todo: TodoItem) {
  return (
    todo.dueDate &&
    dayjs(todo.dueDate).isBefore(dayjs().startOf("day")) &&
    todo.status !== "done" &&
    todo.status !== "cancelled"
  );
}

export default function TodoBoardView({
  onStatusChange,
  onDoubleClick,
  taskOptions: preloadedTaskOptions,
}: Props) {
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [taskOptions, setTaskOptions] = useState<{ label: string; value: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [groupBy, setGroupBy] = useState<GroupKey>("status");
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  const [boardStatusFilters, setBoardStatusFilters] = useState<Set<string>>(new Set());
  const [taskFilter, setTaskFilter] = useState("all");
  const [cardConfig, setCardConfig] = useState<CardConfig>({
    showPriority: true,
    showDueDate: true,
    showTask: true,
    showOverdue: true,
  });

  // 懒加载：看板挂载时拉取数据；若父组件已传入 taskOptions 则复用
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [todoRes, taskRes] = await Promise.all([
        getTodos({ pageSize: 9999 }),
        preloadedTaskOptions ? null : getTasks({ pageSize: 9999 }),
      ]);
      setTodos(todoRes.items);
      if (preloadedTaskOptions) {
        setTaskOptions(preloadedTaskOptions);
      } else if (taskRes) {
        setTaskOptions([
          { label: "全部任务", value: "all" },
          ...taskRes.items.map((t) => ({ label: t.title, value: String(t.id) })),
        ]);
      }
    } finally {
      setLoading(false);
    }
  }, [preloadedTaskOptions]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const toggleConfig = (key: keyof CardConfig) => {
    setCardConfig((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDragStart = useCallback((e: React.DragEvent, todo: TodoItem) => {
    e.dataTransfer.setData("application/json", JSON.stringify({ id: todo.id }));
    e.dataTransfer.effectAllowed = "move";
    (e.currentTarget as HTMLElement).classList.add("opacity-50");
  }, []);

  const handleDragEnd = useCallback((e: React.DragEvent) => {
    (e.currentTarget as HTMLElement).classList.remove("opacity-50");
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, columnKey: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverColumn(columnKey);
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent, targetGroup: string) => {
      e.preventDefault();
      setDragOverColumn(null);
      try {
        const { id } = JSON.parse(e.dataTransfer.getData("application/json"));
        const todo = todos.find((t) => t.id === id);
        if (!todo) return;
        if (groupBy === "status" && targetGroup !== todo.status) {
          await onStatusChange(todo, targetGroup);
          fetchData();
        }
      } catch {
        /* ignore */
      }
    },
    [todos, groupBy, onStatusChange, fetchData],
  );

  const hasAnyTag = cardConfig.showOverdue || cardConfig.showPriority;
  const hasAnyFooter = cardConfig.showDueDate || cardConfig.showTask;

  // 看板内筛选
  const filteredTodos = useMemo(() => {
    return todos.filter((t) => {
      if (taskFilter !== "all" && String(t.taskId) !== taskFilter) return false;
      if (boardStatusFilters.size > 0) {
        const matchOverdue = boardStatusFilters.has("overdue") && isOverdue(t);
        const matchStatus = boardStatusFilters.has(t.status);
        if (!matchOverdue && !matchStatus) return false;
      }
      return true;
    });
  }, [todos, boardStatusFilters, taskFilter]);

  const toggleStatusFilter = (key: string) => {
    setBoardStatusFilters((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const columns = useMemo(() => {
    const groups: {
      key: string;
      label: string;
      dot?: string;
      bg?: string;
      count: number;
      items: TodoItem[];
    }[] = [];

    if (groupBy === "status") {
      const overdueItems = filteredTodos.filter((t) => isOverdue(t));
      const order: Array<{
        key: string;
        label: string;
        dot: string;
        bg: string;
        items: TodoItem[];
      }> = [
        { key: "pending", ...TODO_STATUS.pending, items: [] },
        { key: "in_progress", ...TODO_STATUS.in_progress, items: [] },
        { key: "done", ...TODO_STATUS.done, items: [] },
        { key: "cancelled", ...TODO_STATUS.cancelled, items: [] },
      ];
      if (overdueItems.length > 0) {
        order.unshift({
          key: "overdue",
          label: "已延期",
          dot: "bg-red-500",
          bg: "bg-red-50/20 dark:bg-red-950/5",
          items: [],
        });
      }
      for (const t of filteredTodos) {
        if (isOverdue(t)) {
          order[0].items.push(t);
          continue;
        }
        const col = order.find((c) => c.key === t.status);
        col?.items.push(t);
      }
      for (const o of order) {
        groups.push({
          key: o.key,
          label: o.label,
          dot: o.dot,
          bg: o.bg,
          count: o.items.length,
          items: o.items,
        });
      }
    } else if (groupBy === "task") {
      const taskMap = new Map<string, { label: string; items: TodoItem[] }>();
      const noneItems: TodoItem[] = [];
      for (const t of filteredTodos) {
        const tid = t.taskId ? String(t.taskId) : "__none__";
        if (tid === "__none__") {
          noneItems.push(t);
          continue;
        }
        if (!taskMap.has(tid)) {
          const opt = taskOptions.find((o) => o.value === tid);
          taskMap.set(tid, { label: opt?.label || `任务#${tid}`, items: [] });
        }
        taskMap.get(tid)!.items.push(t);
      }
      if (noneItems.length > 0)
        groups.push({
          key: "__none__",
          label: "未关联",
          count: noneItems.length,
          items: noneItems,
        });
      for (const [tid, g] of taskMap) {
        groups.push({ key: tid, label: g.label, count: g.items.length, items: g.items });
      }
    } else if (groupBy === "priority") {
      const order = [
        "urgent_important",
        "not_urgent_important",
        "urgent_not_important",
        "not_urgent_not_important",
      ];
      const priorityMap = new Map<string, TodoItem[]>();
      const noneItems: TodoItem[] = [];
      for (const t of filteredTodos) {
        // @ts-ignore
        const p = t.task?.priority;
        if (!p) {
          noneItems.push(t);
          continue;
        }
        if (!priorityMap.has(p)) priorityMap.set(p, []);
        priorityMap.get(p)!.push(t);
      }
      for (const p of order) {
        const items = priorityMap.get(p) || [];
        groups.push({ key: p, label: PRIORITY_CONFIG[p]?.label || p, count: items.length, items });
      }
      if (noneItems.length > 0)
        groups.push({
          key: "__none__",
          label: "无优先级",
          count: noneItems.length,
          items: noneItems,
        });
    }

    return groups;
  }, [filteredTodos, groupBy, taskOptions]);

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-5 py-2.5 border-b border-zinc-100 dark:border-zinc-700/40">
        <span className="text-[11px] text-zinc-400 font-medium">分组</span>
        <Select value={groupBy} onValueChange={(v) => setGroupBy(v as GroupKey)}>
          <SelectTrigger className="w-28 h-7 text-[11px] focus:ring-0 focus:ring-offset-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {GROUP_OPTIONS.map((o) => (
              <SelectItem key={o.key} value={o.key}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Task filter */}
        <Select value={taskFilter} onValueChange={setTaskFilter}>
          <SelectTrigger className="w-32 h-7 text-[11px] focus:ring-0 focus:ring-offset-0">
            <SelectValue placeholder="所属任务" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部任务</SelectItem>
            {taskOptions
              .filter((o) => o.value !== "all")
              .map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>

        {/* Status filter — multi-select */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className={`h-7 gap-1 text-[11px] ${boardStatusFilters.size > 0 ? "text-blue-600 bg-blue-50 dark:bg-blue-950/30" : "text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-700/50"}`}
            >
              状态{boardStatusFilters.size > 0 && ` (${boardStatusFilters.size})`}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-36 p-3" align="start">
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-zinc-500 mb-2">状态筛选</p>
              {STATUS_OPTIONS.filter((o) => o.key !== "all").map((o) => (
                <label key={o.key} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={boardStatusFilters.has(o.key)}
                    onCheckedChange={() => toggleStatusFilter(o.key)}
                  />
                  <span className="text-xs text-zinc-700 dark:text-zinc-300">{o.label}</span>
                </label>
              ))}
              {boardStatusFilters.size > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-[10px] text-zinc-400 h-6 mt-1"
                  onClick={() => setBoardStatusFilters(new Set())}
                >
                  清除筛选
                </Button>
              )}
            </div>
          </PopoverContent>
        </Popover>

        {/* Card config */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1 text-[11px] text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-700/50"
            >
              <Settings2 size={12} />
              卡片配置
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-40 p-3" align="start">
            <div className="space-y-2">
              <p className="text-[11px] font-medium text-zinc-500">卡片显示</p>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={cardConfig.showPriority}
                  onCheckedChange={() => toggleConfig("showPriority")}
                />
                <span className="text-xs text-zinc-700 dark:text-zinc-300">优先级</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={cardConfig.showDueDate}
                  onCheckedChange={() => toggleConfig("showDueDate")}
                />
                <span className="text-xs text-zinc-700 dark:text-zinc-300">截止日期</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={cardConfig.showTask}
                  onCheckedChange={() => toggleConfig("showTask")}
                />
                <span className="text-xs text-zinc-700 dark:text-zinc-300">所属任务</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={cardConfig.showOverdue}
                  onCheckedChange={() => toggleConfig("showOverdue")}
                />
                <span className="text-xs text-zinc-700 dark:text-zinc-300">逾期标记</span>
              </label>
            </div>
          </PopoverContent>
        </Popover>

        <span className="flex-1" />
        <span className="text-[11px] text-zinc-400">
          {loading ? "加载中..." : `${filteredTodos.length} 项`}
        </span>
      </div>

      {/* Board */}
      <div className="flex gap-4 p-4 overflow-x-auto flex-1 min-h-[420px]">
        {columns.map((col) => (
          <div
            key={col.key}
            onDragOver={(e) => handleDragOver(e, col.key)}
            onDragLeave={() => setDragOverColumn(null)}
            onDrop={(e) => handleDrop(e, col.key)}
            className={`shrink-0 w-[272px] flex flex-col rounded-xl transition-all duration-200 ${
              dragOverColumn === col.key
                ? "ring-2 ring-blue-400 dark:ring-blue-500 shadow-lg scale-[1.01]"
                : ""
            } ${col.bg || "bg-zinc-50/50 dark:bg-zinc-800/20"}`}
          >
            {/* Column header */}
            <div className="flex items-center gap-2 px-4 py-3">
              {col.dot && <span className={`block h-2.5 w-2.5 rounded-full ${col.dot}`} />}
              <h4 className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                {col.label}
              </h4>
              <span className="text-[11px] font-medium text-zinc-400 bg-white/60 dark:bg-zinc-700/50 rounded-full px-2 py-0.5 ml-auto">
                {col.count}
              </span>
            </div>

            {/* Cards */}
            <div className="flex-1 px-2 pb-2 space-y-2 overflow-y-auto">
              {col.items.map((todo) => {
                const overdue = isOverdue(todo);
                // @ts-ignore
                const task = todo.task;
                const priorityCfg = task?.priority ? PRIORITY_CONFIG[task.priority] : null;

                return (
                  <div
                    key={todo.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, todo)}
                    onDragEnd={handleDragEnd}
                    onDoubleClick={() => onDoubleClick(todo)}
                    className="group bg-white dark:bg-zinc-800/80 rounded-lg border border-zinc-200/60 dark:border-zinc-700/60 p-3 cursor-pointer hover:shadow-md hover:border-zinc-300 dark:hover:border-zinc-600 transition-all duration-150"
                  >
                    {/* Drag handle + title */}
                    <div className="flex items-start gap-1.5">
                      <GripVertical
                        size={12}
                        className="text-zinc-300 dark:text-zinc-600 mt-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      />
                      <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200 leading-relaxed line-clamp-3 flex-1">
                        {todo.title}
                      </p>
                    </div>

                    {/* Tags row */}
                    {hasAnyTag && (
                      <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
                        {cardConfig.showOverdue && overdue && (
                          <Badge className="bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400 border-0 text-[10px] font-medium gap-1">
                            <AlertTriangle size={9} />
                            逾期
                          </Badge>
                        )}
                        {cardConfig.showPriority && priorityCfg && (
                          <Badge
                            className={`${priorityCfg.bg} ${priorityCfg.color} border-0 text-[10px] font-medium`}
                          >
                            {priorityCfg.label}
                          </Badge>
                        )}
                      </div>
                    )}

                    {/* Footer info */}
                    {hasAnyFooter && (
                      <div className="flex items-center justify-between mt-2.5">
                        {cardConfig.showDueDate && todo.dueDate ? (
                          <span
                            className={`text-[10px] flex items-center gap-1 ${overdue ? "text-red-500 font-medium" : "text-zinc-400"}`}
                          >
                            <Clock size={9} />
                            {todo.dueDate}
                          </span>
                        ) : (
                          <span />
                        )}
                        {cardConfig.showTask && task?.title && (
                          <span className="text-[10px] text-zinc-400 bg-zinc-100 dark:bg-zinc-700/50 rounded px-1.5 py-0.5 truncate max-w-[120px]">
                            {task.title}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {col.items.length === 0 && (
                <div className="flex items-center justify-center py-12 text-[11px] text-zinc-300 dark:text-zinc-600">
                  <div className="text-center">
                    <Plus size={16} className="mx-auto mb-1 opacity-30" />
                    拖拽待办至此
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
