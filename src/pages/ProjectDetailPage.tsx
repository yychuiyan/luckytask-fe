import dayjs from "dayjs";
import { ArrowLeft, CheckCircle, MoreHorizontal, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import { type Bug, createBug, deleteBug, getBugs, updateBug } from "../api/bugs";
import {
  createIteration,
  deleteIteration,
  getIterations,
  type Iteration,
  updateIteration,
} from "../api/iterations";
import { getProject, type Project } from "../api/projects";
import {
  createRequirement,
  deleteRequirement,
  getRequirements,
  type Requirement,
  updateRequirement,
} from "../api/requirements";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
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
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "../components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Textarea } from "../components/ui/textarea";

// ============ 常量 ============

const IT_STATUS: Record<string, { color: string; label: string }> = {
  planning: { color: "bg-blue-100 text-blue-700", label: "规划中" },
  in_progress: { color: "bg-yellow-100 text-yellow-700", label: "进行中" },
  done: { color: "bg-green-100 text-green-700", label: "已完成" },
};

const REQ_PRIORITY: Record<string, { color: string; label: string }> = {
  urgent: { color: "bg-orange-100 text-orange-700", label: "很高" },
  high: { color: "bg-red-100 text-red-700", label: "高" },
  medium: { color: "bg-yellow-100 text-yellow-700", label: "中" },
  low: { color: "bg-green-100 text-green-700", label: "低" },
};

const REQ_STATUS: Record<string, string> = {
  pending: "待评估",
  todo: "待开发",
  in_progress: "开发中",
  testing: "测试中",
  done: "已完成",
  cancelled: "已取消",
};

const BUG_SEVERITY: Record<string, { color: string; label: string }> = {
  critical: { color: "bg-red-100 text-red-700", label: "致命" },
  major: { color: "bg-orange-100 text-orange-700", label: "严重" },
  minor: { color: "bg-yellow-100 text-yellow-700", label: "一般" },
  trivial: { color: "bg-zinc-100 text-zinc-600", label: "轻微" },
};

const BUG_STATUS: Record<string, string> = {
  pending: "待确认",
  todo: "待修复",
  in_progress: "修复中",
  verifying: "待验证",
  closed: "已关闭",
};

// ============ 迭代 Tab ============

function IterationTab({ projectId }: { projectId: number }) {
  const [iterations, setIterations] = useState<Iteration[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Iteration | null>(null);
  const [form, setForm] = useState({
    name: "",
    startDate: "",
    endDate: "",
    status: "planning",
    remark: "",
  });
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const fetchAll = useCallback(async () => {
    const res = await getIterations(projectId, 1, 999);
    setIterations(res.items);
  }, [projectId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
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
      startDate: it.startDate,
      endDate: it.endDate,
      status: it.status,
      remark: (it as any).remark || "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) return;
    const payload: any = { name: form.name, projectId, status: form.status };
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
    fetchAll();
  };

  const quickStatus = async (it: Iteration, status: Iteration["status"]) => {
    setIterations((prev) => prev.map((i) => (i.id === it.id ? { ...i, status } : i)));
    try {
      await updateIteration(it.id, { status } as any);
    } catch {
      fetchAll();
    }
  };

  const today = dayjs().format("YYYY-MM-DD");

  return (
    <div className="space-y-4">
      <div className="flex justify-between">
        <h3 className="font-medium text-zinc-800">迭代列表</h3>
        <Button onClick={openCreate} size="sm" className="gap-1">
          <Plus size={14} />
          新建迭代
        </Button>
      </div>

      {iterations.length === 0 ? (
        <p className="text-sm text-zinc-400 py-8 text-center">暂无迭代</p>
      ) : (
        <div className="space-y-3">
          {iterations.map((it) => {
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
                className="bg-zinc-50 rounded-xl p-4 border hover:border-blue-200 transition-colors"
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
                      {it.startDate} → {it.endDate}
                      {it.status !== "done" && (
                        <span className={daysLeft < 0 ? "text-red-500 ml-2" : "text-zinc-400 ml-2"}>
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
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                          <MoreHorizontal size={14} />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-36">
                        <DropdownMenuItem onClick={() => openEdit(it)}>
                          <Pencil size={14} />
                          编辑
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setDeleteId(it.id)}
                          className="text-red-500 focus:text-red-500 focus:bg-red-50"
                        >
                          <Trash2 size={14} />
                          删除
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Progress value={progress} className="h-2 flex-1" />
                  <span className="text-xs text-zinc-500 whitespace-nowrap">{progress}%</span>
                </div>
              </div>
            );
          })}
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
                <Label>结束日期</Label>
                <DatePicker
                  value={form.endDate}
                  onChange={(v) => setForm({ ...form, endDate: v })}
                  placeholder="结束日期"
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
            <Button onClick={handleSubmit} disabled={!form.name.trim()}>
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
          fetchAll();
        }}
      />
    </div>
  );
}

// ============ 需求 Tab ============

function RequirementTab({ projectId, iterations }: { projectId: number; iterations: Iteration[] }) {
  const [reqs, setReqs] = useState<Requirement[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Requirement | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState({
    title: "",
    priority: "medium",
    status: "pending",
    iterationId: "",
    description: "",
  });

  const fetchAll = useCallback(async () => {
    const res = await getRequirements({ projectId, pageSize: 999 });
    setReqs(res.items);
  }, [projectId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const openCreate = () => {
    setEditing(null);
    setForm({ title: "", priority: "medium", status: "pending", iterationId: "", description: "" });
    setDialogOpen(true);
  };
  const openEdit = (r: Requirement) => {
    setEditing(r);
    setForm({
      title: r.title,
      priority: r.priority,
      status: r.status,
      iterationId: r.iterationId ? String(r.iterationId) : "",
      description: r.description || "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) return;
    const payload = {
      title: form.title,
      priority: form.priority,
      status: form.status,
      iterationId: form.iterationId ? Number(form.iterationId) : null,
      description: form.description,
      projectId,
    };
    if (editing) {
      await updateRequirement(editing.id, payload as any);
      toast.success("需求已更新");
    } else {
      await createRequirement(payload as any);
      toast.success("需求已创建");
    }
    setDialogOpen(false);
    fetchAll();
  };

  const quickStatus = async (r: Requirement, status: Requirement["status"]) => {
    setReqs((prev) => prev.map((item) => (item.id === r.id ? { ...item, status } : item)));
    try {
      await updateRequirement(r.id, { status } as any);
    } catch {
      fetchAll();
    }
  };

  const filtered = statusFilter === "all" ? reqs : reqs.filter((r) => r.status === statusFilter);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-medium text-zinc-800">需求列表</h3>
        <Button onClick={openCreate} size="sm" className="gap-1">
          <Plus size={14} />
          新建需求
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex rounded-lg border p-0.5 bg-zinc-100">
          {["all", "pending", "todo", "in_progress", "testing", "done"].map((v) => (
            <button
              key={v}
              onClick={() => setStatusFilter(v)}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${statusFilter === v ? "bg-white shadow font-medium" : "text-zinc-500 hover:text-zinc-700"}`}
            >
              {
                {
                  all: "全部",
                  pending: "待评估",
                  todo: "待开发",
                  in_progress: "开发中",
                  testing: "测试中",
                  done: "已完成",
                }[v]
              }
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border">
        <Table className="table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="w-24">ID</TableHead>
              <TableHead className="w-[160px] whitespace-nowrap">需求名称</TableHead>
              <TableHead className="w-16">优先级</TableHead>
              <TableHead className="w-[68px]">需求状态</TableHead>
              <TableHead className="w-24">所属迭代</TableHead>
              <TableHead className="w-20">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-zinc-400">
                  暂无需求
                </TableCell>
              </TableRow>
            )}
            {filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="text-xs text-zinc-500 font-mono">{r.autoId}</TableCell>
                <TableCell>
                  <span className="text-sm font-medium text-zinc-800 block truncate">
                    {r.title}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge className={`${REQ_PRIORITY[r.priority]?.color} border-0 text-xs`}>
                    {REQ_PRIORITY[r.priority]?.label}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Select
                    value={r.status}
                    onValueChange={(v) => quickStatus(r, v as Requirement["status"])}
                  >
                    <SelectTrigger className="h-7 w-auto min-w-0 border-0 bg-transparent p-0 focus:ring-0 text-xs justify-start gap-0.5 [&>svg]:ml-0 [&>svg]:shrink-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(REQ_STATUS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>
                          {v}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-xs text-zinc-500">{r.iteration?.name || "—"}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => openEdit(r)}
                    >
                      <Pencil size={12} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-red-500"
                      onClick={() => setDeleteId(r.id)}
                    >
                      <Trash2 size={12} />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className="max-w-xl max-h-[90vh] flex flex-col"
          onOpenAutoFocus={editing ? (e) => e.preventDefault() : undefined}
        >
          <DialogHeader>
            <DialogTitle>{editing ? "编辑需求" : "新建需求"}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto py-4 space-y-4">
            <div className="space-y-2">
              <Label>所属迭代</Label>
              <Select
                value={form.iterationId}
                onValueChange={(v) => setForm({ ...form, iterationId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择迭代（可选）" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">不关联</SelectItem>
                  {iterations.map((it) => (
                    <SelectItem key={it.id} value={String(it.id)}>
                      {it.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>需求名称 *</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>优先级</Label>
                <Select
                  value={form.priority}
                  onValueChange={(v) => setForm({ ...form, priority: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(REQ_PRIORITY).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>需求状态</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(REQ_STATUS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>描述</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="描述（可选）"
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit} disabled={!form.title.trim()}>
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
        title="删除需求"
        description="确定删除此需求？"
        onConfirm={async () => {
          if (!deleteId) return;
          await deleteRequirement(deleteId);
          toast.success("需求已删除");
          setDeleteId(null);
          fetchAll();
        }}
      />
    </div>
  );
}

// ============ 缺陷 Tab ============

function BugTab({ projectId, iterations }: { projectId: number; iterations: Iteration[] }) {
  const [bugs, setBugs] = useState<Bug[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [viewMode, setViewMode] = useState(true);
  const [editing, setEditing] = useState<Bug | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState({
    title: "",
    severity: "minor",
    status: "pending",
    iterationId: "",
    reproduceSteps: "",
    expectedResult: "",
    actualResult: "",
    attachment: "",
    remark: "",
  });

  const fetchAll = useCallback(async () => {
    const res = await getBugs({ projectId, pageSize: 999 });
    setBugs(res.items);
  }, [projectId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: "",
      severity: "minor",
      status: "pending",
      iterationId: "",
      reproduceSteps: "",
      expectedResult: "",
      actualResult: "",
      attachment: "",
      remark: "",
    });
    setCreateOpen(true);
  };
  const openEdit = (b: Bug) => {
    setEditing(b);
    setViewMode(true);
    setForm({
      title: b.title,
      severity: b.severity,
      status: b.status,
      iterationId: b.iterationId ? String(b.iterationId) : "",
      reproduceSteps: b.reproduceSteps || "",
      expectedResult: b.expectedResult || "",
      actualResult: b.actualResult || "",
      attachment: b.attachment || "",
      remark: b.remark || "",
    });
    setEditOpen(true);
  };

  const handleSheetSave = async () => {
    if (!form.title.trim() || !editing) return;
    const payload = {
      title: form.title,
      severity: form.severity,
      status: form.status,
      projectId,
      iterationId: form.iterationId ? Number(form.iterationId) : null,
      reproduceSteps: form.reproduceSteps || null,
      expectedResult: form.expectedResult || null,
      actualResult: form.actualResult || null,
      attachment: form.attachment || null,
      remark: form.remark || null,
    };
    await updateBug(editing.id, payload as any);
    toast.success("缺陷已更新");
    setViewMode(true);
    fetchAll();
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) return;
    const payload = {
      title: form.title,
      severity: form.severity,
      status: form.status,
      projectId,
      iterationId: form.iterationId ? Number(form.iterationId) : null,
      reproduceSteps: form.reproduceSteps || null,
      expectedResult: form.expectedResult || null,
      actualResult: form.actualResult || null,
      attachment: form.attachment || null,
      remark: form.remark || null,
    };
    if (editing) {
      await updateBug(editing.id, payload as any);
      toast.success("缺陷已更新");
      setEditOpen(false);
    } else {
      await createBug(payload as any);
      toast.success("缺陷已创建");
      setCreateOpen(false);
    }
    fetchAll();
  };

  const quickStatus = async (b: Bug, status: Bug["status"]) => {
    setBugs((prev) => prev.map((item) => (item.id === b.id ? { ...item, status } : item)));
    try {
      await updateBug(b.id, { status } as any);
    } catch {
      fetchAll();
    }
  };

  const filtered = statusFilter === "all" ? bugs : bugs.filter((b) => b.status === statusFilter);

  const formContent = (
    <div className="flex-1 overflow-y-auto py-4 space-y-4">
      <div className="space-y-2">
        <Label>所属迭代</Label>
        <Select
          value={form.iterationId}
          onValueChange={(v) => setForm({ ...form, iterationId: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="选择迭代（可选）" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">不关联</SelectItem>
            {iterations.map((it) => (
              <SelectItem key={it.id} value={String(it.id)}>
                {it.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>缺陷标题 *</Label>
        <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>严重程度</Label>
          <Select value={form.severity} onValueChange={(v) => setForm({ ...form, severity: v })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(BUG_SEVERITY).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>缺陷状态</Label>
          <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(BUG_STATUS).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label>重现步骤</Label>
        <Textarea
          value={form.reproduceSteps}
          onChange={(e) => setForm({ ...form, reproduceSteps: e.target.value })}
          placeholder="描述复现该缺陷的操作步骤"
          rows={2}
        />
      </div>
      <div className="space-y-2">
        <Label>期望结果</Label>
        <Textarea
          value={form.expectedResult}
          onChange={(e) => setForm({ ...form, expectedResult: e.target.value })}
          placeholder="预期应该发生什么"
          rows={2}
        />
      </div>
      <div className="space-y-2">
        <Label>实际结果</Label>
        <Textarea
          value={form.actualResult}
          onChange={(e) => setForm({ ...form, actualResult: e.target.value })}
          placeholder="实际发生了什么"
          rows={2}
        />
      </div>
      <div className="space-y-2">
        <Label>附件</Label>
        <Input
          value={form.attachment}
          onChange={(e) => setForm({ ...form, attachment: e.target.value })}
          placeholder="附件链接（可选）"
        />
      </div>
      <div className="space-y-2">
        <Label>备注</Label>
        <Textarea
          value={form.remark}
          onChange={(e) => setForm({ ...form, remark: e.target.value })}
          placeholder="备注（可选）"
          rows={2}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-medium text-zinc-800">缺陷列表</h3>
        <Button onClick={openCreate} size="sm" className="gap-1">
          <Plus size={14} />
          新建缺陷
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex rounded-lg border p-0.5 bg-zinc-100">
          {["all", "pending", "todo", "in_progress", "verifying", "closed"].map((v) => (
            <button
              key={v}
              onClick={() => setStatusFilter(v)}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${statusFilter === v ? "bg-white shadow font-medium" : "text-zinc-500 hover:text-zinc-700"}`}
            >
              {
                {
                  all: "全部",
                  pending: "待确认",
                  todo: "待修复",
                  in_progress: "修复中",
                  verifying: "待验证",
                  closed: "已关闭",
                }[v]
              }
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border">
        <Table className="table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="w-24">ID</TableHead>
              <TableHead className="w-[160px] whitespace-nowrap">缺陷标题</TableHead>
              <TableHead className="w-16">严重</TableHead>
              <TableHead className="w-[68px]">缺陷状态</TableHead>
              <TableHead className="w-24">所属迭代</TableHead>
              <TableHead className="w-20">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-zinc-400">
                  暂无缺陷
                </TableCell>
              </TableRow>
            )}
            {filtered.map((b) => (
              <TableRow key={b.id} onClick={() => openEdit(b)} className="cursor-pointer">
                <TableCell className="text-xs text-zinc-500 font-mono">{b.autoId}</TableCell>
                <TableCell>
                  <span className="text-sm font-medium text-zinc-800 block truncate">
                    {b.title}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge className={`${BUG_SEVERITY[b.severity]?.color} border-0 text-xs`}>
                    {BUG_SEVERITY[b.severity]?.label}
                  </Badge>
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Select
                    value={b.status}
                    onValueChange={(v) => quickStatus(b, v as Bug["status"])}
                  >
                    <SelectTrigger className="h-7 w-auto min-w-0 border-0 bg-transparent p-0 focus:ring-0 text-xs justify-start gap-0.5 [&>svg]:ml-0 [&>svg]:shrink-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(BUG_STATUS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>
                          {v}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-xs text-zinc-500">{b.iteration?.name || "—"}</TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-red-500"
                      onClick={() => setDeleteId(b.id)}
                    >
                      <Trash2 size={12} />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* 新建弹窗 */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>新建缺陷</DialogTitle>
          </DialogHeader>
          {formContent}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit} disabled={!form.title.trim()}>
              创建
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 编辑抽屉 */}
      <Sheet open={editOpen} onOpenChange={setEditOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-xl max-h-full flex flex-col"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <SheetHeader>
            <SheetTitle>编辑/查看缺陷</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto py-4 space-y-4">
            <div className="space-y-2">
              <Label>所属迭代</Label>
              {viewMode ? (
                <Input
                  value={iterations.find((it) => String(it.id) === form.iterationId)?.name || "—"}
                  readOnly
                  className="text-sm"
                />
              ) : (
                <Select
                  value={form.iterationId}
                  onValueChange={(v) => setForm({ ...form, iterationId: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择迭代（可选）" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">不关联</SelectItem>
                    {iterations.map((it) => (
                      <SelectItem key={it.id} value={String(it.id)}>
                        {it.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="space-y-2">
              <Label>缺陷标题</Label>
              {viewMode ? (
                <div className="text-sm text-zinc-700 bg-zinc-50 rounded-lg p-2.5">
                  {form.title || "—"}
                </div>
              ) : (
                <Input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>严重程度</Label>
                {viewMode ? (
                  <Input
                    value={BUG_SEVERITY[form.severity]?.label || "—"}
                    readOnly
                    className="text-sm"
                  />
                ) : (
                  <Select
                    value={form.severity}
                    onValueChange={(v) => setForm({ ...form, severity: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(BUG_SEVERITY).map(([k, v]) => (
                        <SelectItem key={k} value={k}>
                          {v.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div className="space-y-2">
                <Label>缺陷状态</Label>
                {viewMode ? (
                  <Input value={BUG_STATUS[form.status] || "—"} readOnly className="text-sm" />
                ) : (
                  <Select
                    value={form.status}
                    onValueChange={(v) => setForm({ ...form, status: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(BUG_STATUS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>
                          {v}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label>重现步骤</Label>
              {viewMode ? (
                <div className="text-sm text-zinc-700 bg-zinc-50 rounded-lg p-3 whitespace-pre-wrap">
                  {form.reproduceSteps || "—"}
                </div>
              ) : (
                <Textarea
                  value={form.reproduceSteps}
                  onChange={(e) => setForm({ ...form, reproduceSteps: e.target.value })}
                  placeholder="描述复现该缺陷的操作步骤"
                  rows={3}
                />
              )}
            </div>
            <div className="space-y-2">
              <Label>期望结果</Label>
              {viewMode ? (
                <div className="text-sm text-zinc-700 bg-zinc-50 rounded-lg p-3 whitespace-pre-wrap">
                  {form.expectedResult || "—"}
                </div>
              ) : (
                <Textarea
                  value={form.expectedResult}
                  onChange={(e) => setForm({ ...form, expectedResult: e.target.value })}
                  placeholder="预期应该发生什么"
                  rows={3}
                />
              )}
            </div>
            <div className="space-y-2">
              <Label>实际结果</Label>
              {viewMode ? (
                <div className="text-sm text-zinc-700 bg-zinc-50 rounded-lg p-3 whitespace-pre-wrap">
                  {form.actualResult || "—"}
                </div>
              ) : (
                <Textarea
                  value={form.actualResult}
                  onChange={(e) => setForm({ ...form, actualResult: e.target.value })}
                  placeholder="实际发生了什么"
                  rows={3}
                />
              )}
            </div>
            <div className="space-y-2">
              <Label>附件</Label>
              {viewMode ? (
                <div className="text-sm text-zinc-700 bg-zinc-50 rounded-lg p-2.5">
                  {form.attachment || "—"}
                </div>
              ) : (
                <Input
                  value={form.attachment}
                  onChange={(e) => setForm({ ...form, attachment: e.target.value })}
                  placeholder="附件链接（可选）"
                />
              )}
            </div>
            <div className="space-y-2">
              <Label>备注</Label>
              {viewMode ? (
                <div className="text-sm text-zinc-700 bg-zinc-50 rounded-lg p-3 whitespace-pre-wrap">
                  {form.remark || "—"}
                </div>
              ) : (
                <Textarea
                  value={form.remark}
                  onChange={(e) => setForm({ ...form, remark: e.target.value })}
                  placeholder="备注（可选）"
                  rows={3}
                />
              )}
            </div>
          </div>
          <SheetFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              关闭
            </Button>
            {viewMode ? (
              <Button onClick={() => setViewMode(false)}>编辑</Button>
            ) : (
              <Button onClick={handleSheetSave} disabled={!form.title.trim()}>
                保存
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(v) => {
          if (!v) setDeleteId(null);
        }}
        title="删除缺陷"
        description="确定删除此缺陷？"
        onConfirm={async () => {
          if (!deleteId) return;
          await deleteBug(deleteId);
          toast.success("缺陷已删除");
          setDeleteId(null);
          fetchAll();
        }}
      />
    </div>
  );
}

// ============ 主页面 ============

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [iterations, setIterations] = useState<Iteration[]>([]);
  const projectId = Number(id);

  useEffect(() => {
    getProject(projectId).then(setProject);
    getIterations(projectId, 1, 999).then((res) => setIterations(res.items));
  }, [projectId]);

  if (!project) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/projects")}>
          <ArrowLeft size={20} />
        </Button>
        <div>
          <h2 className="text-lg font-semibold text-zinc-800">{project.name}</h2>
          {project.description && <p className="text-sm text-zinc-500">{project.description}</p>}
        </div>
      </div>

      <Tabs defaultValue="iterations">
        <TabsList>
          <TabsTrigger value="iterations" className="cursor-pointer">
            迭代
          </TabsTrigger>
          <TabsTrigger value="requirements" className="cursor-pointer">
            需求
          </TabsTrigger>
          <TabsTrigger value="bugs" className="cursor-pointer">
            缺陷
          </TabsTrigger>
        </TabsList>

        <TabsContent value="iterations">
          <IterationTab projectId={projectId} />
        </TabsContent>
        <TabsContent value="requirements">
          <RequirementTab projectId={projectId} iterations={iterations} />
        </TabsContent>
        <TabsContent value="bugs">
          <BugTab projectId={projectId} iterations={iterations} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
