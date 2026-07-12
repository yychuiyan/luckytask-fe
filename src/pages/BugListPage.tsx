import { Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { type Bug, createBug, deleteBug, getBugs, updateBug } from "../api/bugs";
import { getIterations, type Iteration } from "../api/iterations";
import { getProjects, type Project } from "../api/projects";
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
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "../components/ui/sheet";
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

export default function BugListPage() {
  const { config: menuConfig } = useMenuConfig();
  const [bugs, setBugs] = useState<Bug[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [iterations, setIterations] = useState<Iteration[]>([]);
  const [projectFilter, setProjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [viewMode, setViewMode] = useState(true);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [editing, setEditing] = useState<Bug | null>(null);
  const [form, setForm] = useState({
    title: "",
    projectId: "",
    severity: "minor",
    status: "pending",
    iterationId: "",
    reproduceSteps: "",
    expectedResult: "",
    actualResult: "",
    attachment: "",
    remark: "",
  });

  const fetchData = useCallback(
    async (p: number) => {
      setLoading(true);
      try {
        const params: any = { page: p, pageSize: PAGE_SIZE };
        if (projectFilter !== "all") params.projectId = Number(projectFilter);
        if (statusFilter !== "all") params.status = statusFilter;
        const res = await getBugs(params);
        setBugs(res.items);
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
      projectId: String(b.projectId),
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

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.projectId) return;
    const payload = {
      title: form.title,
      projectId: Number(form.projectId),
      severity: form.severity,
      status: form.status,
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
    refresh();
  };

  const handleSheetSave = async () => {
    if (!form.title.trim() || !form.projectId || !editing) return;
    const payload = {
      title: form.title,
      projectId: Number(form.projectId),
      severity: form.severity,
      status: form.status,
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
    refresh();
  };

  const quickStatus = async (b: Bug, s: string) => {
    await updateBug(b.id, { status: s } as any);
    refresh();
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-semibold text-zinc-800">
            {menuConfig?.bugs?.label || "缺陷管理"}
          </h2>
          <p className="text-xs text-zinc-400">{total > 0 ? `共 ${total} 条缺陷` : "暂无缺陷"}</p>
        </div>
        <Button onClick={openCreate} size="sm" className="gap-1">
          <Plus size={14} />
          新建缺陷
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
          {["all", "pending", "todo", "in_progress", "verifying", "closed"].map((v) => (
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
            ) : bugs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-zinc-400">
                  暂无缺陷
                </TableCell>
              </TableRow>
            ) : null}
            {bugs.map((b) => (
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
                  <Select value={b.status} onValueChange={(v) => quickStatus(b, v)}>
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
                <TableCell className="text-xs text-zinc-500">{b.project?.name || "—"}</TableCell>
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

      {/* 新建弹窗 */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>新建缺陷</DialogTitle>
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
              <Label>缺陷标题 *</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>严重程度</Label>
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
                placeholder="备注信息（可选）"
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit} disabled={!form.title.trim() || !form.projectId}>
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
              <Label>所属项目</Label>
              <Input
                value={projects.find((p) => String(p.id) === form.projectId)?.name || "—"}
                readOnly
                className="text-sm"
              />
            </div>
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
                  disabled={!form.projectId}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={form.projectId ? "选择迭代（可选）" : "请先选择项目"}
                    />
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
                  placeholder="备注信息（可选）"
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
              <Button onClick={handleSheetSave} disabled={!form.title.trim() || !form.projectId}>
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
          refresh();
        }}
      />
    </div>
  );
}
