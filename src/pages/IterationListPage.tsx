import dayjs from "dayjs";
import { CheckCircle, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import {
  createIteration,
  deleteIteration,
  getIterations,
  type Iteration,
  updateIteration,
} from "../api/iterations";
import { getProjects, type Project } from "../api/projects";
import DatePicker from "../components/DatePicker";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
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
import { Progress } from "../components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Textarea } from "../components/ui/textarea";
import { useMenuConfig } from "../contexts/MenuContext";

const IT_STATUS: Record<string, { color: string; label: string }> = {
  planning: { color: "bg-blue-100 text-blue-700", label: "规划中" },
  in_progress: { color: "bg-yellow-100 text-yellow-700", label: "进行中" },
  done: { color: "bg-green-100 text-green-700", label: "已完成" },
};

export default function IterationListPage() {
  const { config: menuConfig } = useMenuConfig();
  const [iterations, setIterations] = useState<Iteration[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectFilter, setProjectFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Iteration | null>(null);
  const [form, setForm] = useState({
    name: "",
    projectId: "",
    startDate: "",
    endDate: "",
    status: "planning",
    remark: "",
  });
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const fetchData = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const projectId = projectFilter !== "all" ? Number(projectFilter) : undefined;
      const [its, pjs] = await Promise.all([
        getIterations(projectId, p, PAGE_SIZE),
        getProjects(undefined, 1, 999),
      ]);
      setIterations(its.items);
      setTotal(its.total);
      setProjects(pjs.items);
    } finally {
      setLoading(false);
    }
  }, [projectFilter]);

  useEffect(() => {
    fetchData(page);
  }, [page, fetchData]);

  const refresh = () => fetchData(page);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      projectId: "",
      startDate: new Date().toISOString().slice(0, 10),
      endDate: "",
      status: "planning",
      remark: "",
    });
    setDialogOpen(true);
  };
  const openEdit = (it: Iteration) => {
    setEditing(it);
    setForm({
      name: it.name,
      projectId: String(it.projectId),
      startDate: it.startDate,
      endDate: it.endDate,
      status: it.status,
      remark: it.remark || "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.projectId) return;
    const payload: any = {
      name: form.name,
      projectId: Number(form.projectId),
      status: form.status,
    };
    if (form.startDate) payload.startDate = form.startDate;
    if (form.endDate) payload.endDate = form.endDate;
    if (form.remark) payload.remark = form.remark;
    if (editing) {
      await updateIteration(editing.id, payload);
      toast.success("迭代已更新");
    } else {
      await createIteration(payload);
      toast.success("迭代已创建");
    }
    setDialogOpen(false);
    refresh();
  };

  const quickStatus = async (it: Iteration, status: Iteration["status"]) => {
    // 乐观更新，避免列表抖动
    setIterations((prev) => prev.map((i) => (i.id === it.id ? { ...i, status } : i)));
    try {
      await updateIteration(it.id, { status } as any);
    } catch {
      refresh(); // 失败时回滚
    }
  };

  const today = dayjs().format("YYYY-MM-DD");
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-semibold text-zinc-800">
            {menuConfig?.iterations?.label || "迭代管理"}
          </h2>
          <p className="text-xs text-zinc-400">{total > 0 ? `共 ${total} 个迭代` : "暂无迭代"}</p>
        </div>
        <Button onClick={openCreate} size="sm" className="gap-1">
          <Plus size={14} />
          新建迭代
        </Button>
      </div>

      <div className="flex items-center gap-3">
        <Select value={projectFilter} onValueChange={setProjectFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="全部项目" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部项目</SelectItem>
            {projects.map((p) => (
              <SelectItem key={p.id} value={String(p.id)}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-zinc-400">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-blue-600" />
          <span className="text-sm">加载中...</span>
        </div>
      ) : iterations.length === 0 ? (
        <p className="text-sm text-zinc-400 py-12 text-center">暂无迭代</p>
      ) : (
        <div className="space-y-3">
          {iterations
            .map((it) => {
              const totalDays = dayjs(it.endDate).diff(dayjs(it.startDate), "day");
              const elapsed = dayjs(today).diff(dayjs(it.startDate), "day");
              const progress =
                totalDays > 0
                  ? Math.min(100, Math.max(0, Math.round((elapsed / totalDays) * 100)))
                  : 0;
              const daysLeft = dayjs(it.endDate).diff(dayjs(today), "day");
              return (
                <div
                  key={it.id}
                  className="bg-white rounded-xl p-4 border hover:border-blue-200 transition-colors"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-zinc-800">{it.name}</span>
                        <Badge className={`${IT_STATUS[it.status]?.color} border-0 text-xs`}>
                          {IT_STATUS[it.status]?.label}
                        </Badge>
                      </div>
                      <div className="text-xs text-zinc-500 mt-1">
                        {it.project?.name && <span className="mr-2">📦 {it.project.name}</span>}
                        {it.startDate} → {it.endDate}
                        {it.status !== "done" && (
                          <span
                            className={daysLeft < 0 ? "text-red-500 ml-2" : "text-zinc-400 ml-2"}
                          >
                            {daysLeft < 0
                              ? `逾期${Math.abs(daysLeft)}天`
                              : daysLeft === 0
                                ? "今天截止"
                                : `剩${daysLeft}天`}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {it.status === "planning" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => quickStatus(it, "in_progress")}
                        >
                          <Play size={12} className="mr-1" />
                          开始
                        </Button>
                      )}
                      {it.status === "in_progress" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => quickStatus(it, "done")}
                        >
                          <CheckCircle size={12} className="mr-1" />
                          完成
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => openEdit(it)}
                      >
                        <Pencil size={12} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs text-red-500"
                        onClick={() => setDeleteId(it.id)}
                      >
                        <Trash2 size={12} />
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Progress value={progress} className="h-2 flex-1" />
                    <span className="text-xs text-zinc-500">{progress}%</span>
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* 分页 */}
      {total > PAGE_SIZE && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2 text-xs"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            上一页
          </Button>
          <span className="text-xs text-zinc-400 px-2">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2 text-xs"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            下一页
          </Button>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className="max-w-lg max-h-[90vh] flex flex-col"
          onOpenAutoFocus={editing ? (e) => e.preventDefault() : undefined}
        >
          <DialogHeader>
            <DialogTitle>{editing ? "编辑迭代" : "新建迭代"}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto py-4 space-y-4">
            <div className="space-y-2">
              <Label>名称 *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>所属项目 *</Label>
              <Select
                value={form.projectId}
                onValueChange={(v) => setForm({ ...form, projectId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择项目" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>开始日期</Label>
                <DatePicker
                  value={form.startDate}
                  onChange={(v) => setForm({ ...form, startDate: v })}
                  placeholder="开始日期"
                />
              </div>
              <div className="space-y-2">
                <Label>截止日期</Label>
                <DatePicker
                  value={form.endDate}
                  onChange={(v) => setForm({ ...form, endDate: v })}
                  placeholder="截止日期"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>迭代状态</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(IT_STATUS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>备注</Label>
              <Textarea
                value={form.remark}
                onChange={(e) => setForm({ ...form, remark: e.target.value })}
                placeholder="备注信息（可选）"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit} disabled={!form.name.trim() || !form.projectId}>
              {editing ? "保存" : "创建"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(v) => {
          if (!v) setDeleteId(null);
        }}
        title="删除迭代"
        description="确定删除此迭代？"
        onConfirm={async () => {
          if (!deleteId) return;
          await deleteIteration(deleteId);
          toast.success("迭代已删除");
          setDeleteId(null);
          refresh();
        }}
      />
    </div>
  );
}
