import dayjs from "dayjs";
import { Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { getTask, type Task, type TodoItem } from "../api/tasks";
import { createTodo, deleteTodo, updateTodo } from "../api/todos";
import { useAuth } from "../contexts/AuthContext";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Progress } from "./ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "./ui/sheet";

const TASK_STATUS: Record<string, { color: string; label: string }> = {
  pool: { color: "bg-zinc-100 text-zinc-700", label: "任务池" },
  in_progress: { color: "bg-blue-100 text-blue-700", label: "进行中" },
  done: { color: "bg-green-100 text-green-700", label: "已完成" },
  closed: { color: "bg-zinc-100 text-zinc-400", label: "已关闭" },
};

const PRIORITY_CONFIG: Record<string, { color: string; label: string }> = {
  urgent_important: { color: "bg-red-100 text-red-700", label: "重要紧急" },
  not_urgent_important: { color: "bg-orange-100 text-orange-700", label: "重要不紧急" },
  urgent_not_important: { color: "bg-yellow-100 text-yellow-700", label: "紧急不重要" },
  not_urgent_not_important: { color: "bg-zinc-100 text-zinc-600", label: "不重要不紧急" },
};

interface Props {
  task: Task | null;
  open: boolean;
  onClose: (changed?: boolean) => void;
}

export default function TaskDetailSheet({ task, open, onClose }: Props) {
  const { user } = useAuth();
  const [detail, setDetail] = useState<Task | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [deletePopover, setDeletePopover] = useState<number | null>(null);

  const period = (() => {
    if (!detail?.startDate || !detail?.endDate) return null;
    const start = dayjs(detail.startDate);
    const end = dayjs(detail.endDate);
    const totalDays = end.diff(start, "day") + 1;
    if (totalDays <= 0) return null;
    const years = Math.floor(totalDays / 365);
    const months = Math.floor((totalDays % 365) / 30);
    const days = (totalDays % 365) % 30;
    const parts: string[] = [];
    if (years > 0) parts.push(`${years}年`);
    if (months > 0) parts.push(`${months}月`);
    if (days > 0) parts.push(`${days}天`);
    return parts.join("") || `${totalDays}天`;
  })();

  const fetchDetail = useCallback(async () => {
    if (!task) return;
    try {
      setDetail(await getTask(task.id));
    } catch {
      /* ignore */
    }
  }, [task]);

  useEffect(() => {
    if (open && task) fetchDetail();
  }, [open, task, fetchDetail]);

  const handleTodoStatus = async (todo: TodoItem, newStatus: string) => {
    await updateTodo(todo.id, { status: newStatus as TodoItem["status"] });
    fetchDetail();
  };

  const handleAdd = async () => {
    if (!newTitle.trim() || !task) return;
    await createTodo({ taskId: task.id, title: newTitle.trim() });
    setNewTitle("");
    fetchDetail();
  };

  const handleDelete = async (id: number) => {
    await deleteTodo(id);
    fetchDetail();
  };

  const stats = detail?.stats;
  const st = detail ? TASK_STATUS[detail.status] : null;
  const pr = detail ? PRIORITY_CONFIG[detail.priority] : null;

  return (
    <Sheet
      open={open}
      onOpenChange={(v: boolean) => {
        if (!v) onClose();
      }}
    >
      <SheetContent
        className="w-[480px] sm:max-w-[480px] p-0"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {detail && (
          <div className="flex flex-col h-full">
            <SheetHeader className="px-6 pt-6 pb-4 border-b">
              <SheetTitle className="text-lg">{detail.title}</SheetTitle>
              <div className="flex items-center gap-2 mt-2">
                {st && <Badge className={`${st.color} border-0`}>{st.label}</Badge>}
                {pr && <Badge className={`${pr.color} border-0`}>{pr.label}</Badge>}
                {detail.assignee && (
                  <span className="text-sm text-zinc-500">👤 {detail.assignee}</span>
                )}
              </div>
            </SheetHeader>

            {/* Progress */}
            <div className="px-6 py-4 bg-zinc-50 border-b">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">完成进度</span>
                <span className="text-sm text-zinc-500">
                  {stats?.doneTodos || 0} / {stats?.totalTodos || 0} 项
                </span>
              </div>
              <Progress value={stats?.progress || 0} className="h-2" />
            </div>

            {/* Info */}
            <div className="px-6 py-4 border-b">
              <h4 className="text-sm font-medium mb-3">基本信息</h4>
              <div className="grid grid-cols-2 gap-y-2 text-sm">
                <div>
                  <span className="text-zinc-400">开始日期：</span>
                  {detail.startDate ? dayjs(detail.startDate).format("YYYY-MM-DD") : "-"}
                </div>
                <div>
                  <span className="text-zinc-400">结束日期：</span>
                  {detail.endDate ? dayjs(detail.endDate).format("YYYY-MM-DD") : "-"}
                </div>
                <div>
                  <span className="text-zinc-400">任务周期：</span>
                  {period || "-"}
                </div>
                <div>
                  <span className="text-zinc-400">执行人：</span>
                  {detail.assignee || user?.nickname || "-"}
                </div>
                <div>
                  <span className="text-zinc-400">创建时间：</span>
                  {dayjs(detail.createdAt).format("YYYY-MM-DD HH:mm")}
                </div>
                <div>
                  <span className="text-zinc-400">更新时间：</span>
                  {dayjs(detail.updatedAt).format("YYYY-MM-DD HH:mm")}
                </div>
              </div>
              {detail.remark && (
                <p className="mt-3 text-sm text-zinc-500 bg-zinc-50 p-3 rounded-lg">
                  {detail.remark}
                </p>
              )}
            </div>

            {/* Todos */}
            <div className="flex-1 overflow-auto px-6 py-4">
              <h4 className="text-sm font-medium mb-3">待办事项 ({stats?.totalTodos || 0})</h4>

              <div className="flex gap-2 mb-4">
                <Input
                  placeholder="添加待办，回车确认..."
                  value={newTitle}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewTitle(e.target.value)}
                  onKeyDown={(e: React.KeyboardEvent) => e.key === "Enter" && handleAdd()}
                  className="flex-1"
                />
                <Button size="icon" onClick={handleAdd}>
                  <Plus size={16} />
                </Button>
              </div>

              <div className="space-y-1">
                {(detail.todos || []).map((todo) => (
                  <div
                    key={todo.id}
                    className="flex items-center gap-1 rounded-lg p-2.5 transition-colors hover:bg-zinc-50"
                  >
                    <span
                      className={`text-sm flex-1 min-w-0 ${
                        todo.status === "done" || todo.status === "cancelled"
                          ? "text-zinc-400"
                          : "text-zinc-800"
                      }`}
                    >
                      {todo.title}
                    </span>
                    <Select value={todo.status} onValueChange={(v) => handleTodoStatus(todo, v)}>
                      <SelectTrigger className="h-7 w-auto border-0 bg-transparent hover:bg-zinc-100 rounded px-1.5 p-0 focus:ring-0 text-[11px] font-medium whitespace-nowrap">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">待开始</SelectItem>
                        <SelectItem value="in_progress">进行中</SelectItem>
                        <SelectItem value="done">已完成</SelectItem>
                        <SelectItem value="cancelled">已取消</SelectItem>
                      </SelectContent>
                    </Select>
                    <Popover
                      open={deletePopover === todo.id}
                      onOpenChange={(v) => setDeletePopover(v ? todo.id : null)}
                    >
                      <PopoverTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-zinc-400 hover:text-red-500 shrink-0"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-3">
                        <div className="text-sm mb-3">删除此待办？</div>
                        <div className="flex gap-2 justify-end">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDeletePopover(null)}
                          >
                            取消
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => {
                              handleDelete(todo.id);
                              setDeletePopover(null);
                            }}
                          >
                            删除
                          </Button>
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                ))}
                {(!detail.todos || detail.todos.length === 0) && (
                  <div className="text-center py-8 text-zinc-400 text-sm">暂无待办事项</div>
                )}
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
