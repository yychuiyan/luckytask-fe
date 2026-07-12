import { Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { getIterations, type Iteration } from "../api/iterations";
import { getProjects, type Project } from "../api/projects";
import {
  createRequirement,
  deleteRequirement,
  getRequirements,
  type Requirement,
  updateRequirement,
} from "../api/requirements";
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
import { useMenuConfig } from "../contexts/MenuContext";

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

export default function RequirementListPage() {
  const { config: menuConfig } = useMenuConfig();
  const [reqs, setReqs] = useState<Requirement[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [iterations, setIterations] = useState<Iteration[]>([]);
  const [projectFilter, setProjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Requirement | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState({
    title: "",
    projectId: "",
    priority: "medium",
    status: "pending",
    iterationId: "",
    description: "",
  });

  const fetchData = useCallback(
    async (p: number) => {
      setLoading(true);
      try {
        const params: any = { page: p, pageSize: PAGE_SIZE };
        if (projectFilter !== "all") params.projectId = Number(projectFilter);
        if (statusFilter !== "all") params.status = statusFilter;
        const res = await getRequirements(params);
        setReqs(res.items);
        setTotal(res.total);
      } finally {
        setLoading(false);
      }
    },
    [projectFilter, statusFilter],
  );

  useEffect(() => {
    fetchData(page);
  }, [page, fetchData]);

  // 单独加载项目列表（全量，用于选择器）
  useEffect(() => {
    getProjects(undefined, 1, 999).then((pjs) => setProjects(pjs.items));
  }, []);

  // 当选中项目变化时加载对应迭代列表
  useEffect(() => {
    if (form.projectId) {
      getIterations(Number(form.projectId), 1, 999).then((its) => setIterations(its.items));
    } else {
      setIterations([]);
    }
  }, [form.projectId]);

  const refresh = () => fetchData(page);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: "",
      projectId: "",
      priority: "medium",
      status: "pending",
      iterationId: "",
      description: "",
    });
    setDialogOpen(true);
  };
  const openEdit = (r: Requirement) => {
    setEditing(r);
    setForm({
      title: r.title,
      projectId: String(r.projectId),
      priority: r.priority,
      status: r.status,
      iterationId: r.iterationId ? String(r.iterationId) : "",
      description: r.description || "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.projectId) return;
    const payload = {
      title: form.title,
      projectId: Number(form.projectId),
      priority: form.priority,
      status: form.status,
      iterationId: form.iterationId ? Number(form.iterationId) : null,
      description: form.description,
    };
    if (editing) {
      await updateRequirement(editing.id, payload as any);
      toast.success("需求已更新");
    } else {
      await createRequirement(payload as any);
      toast.success("需求已创建");
    }
    setDialogOpen(false);
    refresh();
  };

  const quickStatus = async (r: Requirement, s: string) => {
    await updateRequirement(r.id, { status: s } as any);
    refresh();
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-semibold text-zinc-800">
            {menuConfig?.requirements?.label || "需求管理"}
          </h2>
          <p className="text-xs text-zinc-400">{total > 0 ? `共 ${total} 条需求` : "暂无需求"}</p>
        </div>
        <Button onClick={openCreate} size="sm" className="gap-1">
          <Plus size={14} />
          新建需求
        </Button>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <Select
          value={projectFilter}
          onValueChange={(v) => {
            setProjectFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-40">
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
        <div className="flex rounded-lg border p-0.5 bg-zinc-100">
          {["all", "pending", "todo", "in_progress", "testing", "done"].map((v) => (
            <button
              key={v}
              onClick={() => {
                setStatusFilter(v);
                setPage(1);
              }}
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
              <TableHead className="w-28">所属项目</TableHead>
              <TableHead className="w-24">所属迭代</TableHead>
              <TableHead className="w-20">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">
                  <div className="flex items-center justify-center gap-2 text-zinc-400">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-blue-600" />
                    <span className="text-sm">加载中...</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : reqs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-zinc-400">
                  暂无需求
                </TableCell>
              </TableRow>
            ) : null}
            {reqs.map((r) => (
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
                  <Select value={r.status} onValueChange={(v) => quickStatus(r, v)}>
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
                <TableCell className="text-xs text-zinc-500">{r.project?.name || "—"}</TableCell>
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
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteId(r.id);
                      }}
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
          className="max-w-xl max-h-[90vh] flex flex-col"
          onOpenAutoFocus={editing ? (e) => e.preventDefault() : undefined}
        >
          <DialogHeader>
            <DialogTitle>{editing ? "编辑需求" : "新建需求"}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto py-4 space-y-4">
            <div className="space-y-2">
              <Label>所属项目 *</Label>
              <Select
                value={form.projectId}
                onValueChange={(v) => setForm({ ...form, projectId: v, iterationId: "" })}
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
            <div className="space-y-2">
              <Label>所属迭代</Label>
              <Select
                value={form.iterationId}
                onValueChange={(v) => setForm({ ...form, iterationId: v })}
                disabled={!form.projectId}
              >
                <SelectTrigger>
                  <SelectValue placeholder={form.projectId ? "选择迭代（可选）" : "请先选择项目"} />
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
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit} disabled={!form.title.trim() || !form.projectId}>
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
          refresh();
        }}
      />
    </div>
  );
}
