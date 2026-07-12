import {
  Archive,
  ChevronRight,
  FolderKanban,
  Layers,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  Undo2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import {
  createProject,
  deleteProject,
  getProjects,
  type Project,
  updateProject,
} from "../api/projects";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Textarea } from "../components/ui/textarea";
import { useMenuConfig } from "../contexts/MenuContext";

const STATUS_CONFIG: Record<string, { color: string; label: string }> = {
  planning: {
    color: "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400",
    label: "规划中",
  },
  in_progress: {
    color: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400",
    label: "进行中",
  },
  archived: {
    color: "bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500",
    label: "已归档",
  },
};

export default function ProjectListPage() {
  const { config: menuConfig } = useMenuConfig();
  const [projects, setProjects] = useState<Project[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [form, setForm] = useState({ name: "", description: "", status: "planning" });
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Project | null>(null);
  const navigate = useNavigate();

  const fetchPage = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const res = await getProjects(undefined, p, PAGE_SIZE);
      setProjects(res.items);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPage(page);
  }, [page, fetchPage]);

  const refresh = () => fetchPage(page);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", description: "", status: "planning" });
    setDialogOpen(true);
  };
  const openEdit = (p: Project) => {
    setEditing(p);
    setForm({ name: p.name, description: p.description || "", status: p.status });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) return;
    if (editing) {
      await updateProject(editing.id, form as any);
      toast.success("项目已更新");
    } else {
      await createProject(form as any);
      toast.success("项目已创建");
    }
    setDialogOpen(false);
    refresh();
  };

  const handleArchive = (p: Project) => {
    setArchiveTarget(p);
  };

  const handleUnarchive = async (p: Project) => {
    await updateProject(p.id, { status: "planning" } as any);
    refresh();
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 dark:bg-violet-950/50">
            <FolderKanban size={18} className="text-violet-500" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-zinc-800 dark:text-zinc-200">
              {menuConfig?.projects?.label || "项目管理"}
            </h2>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">
              {total > 0 ? `共 ${total} 个项目` : "暂无项目"}
            </p>
          </div>
        </div>
        <Button onClick={openCreate} size="sm" className="gap-1.5 text-xs">
          <Plus size={14} />
          新建项目
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-zinc-400">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-zinc-300 border-t-blue-600" />
          <span className="text-sm">加载中...</span>
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-50 dark:bg-zinc-800 mb-4">
            <Layers size={32} className="text-zinc-300 dark:text-zinc-600" />
          </div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">暂无项目</p>
          <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1 mb-4">创建第一个项目开始吧</p>
          <Button onClick={openCreate} variant="outline" size="sm" className="gap-1.5 text-xs">
            <Plus size={14} />
            新建项目
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((p) => (
              <div
                key={p.id}
                onClick={() => navigate(`/projects/${p.id}`)}
                className="group relative overflow-hidden rounded-2xl border border-zinc-200/60 dark:border-zinc-700/60 bg-white dark:bg-zinc-800/60 p-5 cursor-pointer transition-all hover:shadow-lg hover:border-violet-200 dark:hover:border-violet-800 hover:-translate-y-0.5"
              >
                {/* Decorative accent */}
                <div className="absolute top-0 right-0 w-20 h-20 -mr-6 -mt-6 rounded-full bg-violet-50 dark:bg-violet-950/30 opacity-50 group-hover:scale-150 transition-transform duration-500" />

                <div className="relative">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 dark:bg-violet-950/50 shrink-0">
                        <span className="text-xs font-bold text-violet-500">
                          {p.name.charAt(0)}
                        </span>
                      </div>
                      <h3 className="font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                        {p.name}
                      </h3>
                    </div>
                    <Badge
                      className={`${STATUS_CONFIG[p.status]?.color} border-0 text-xs font-medium shrink-0`}
                    >
                      {STATUS_CONFIG[p.status]?.label}
                    </Badge>
                  </div>

                  {p.description ? (
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4 line-clamp-2">
                      {p.description}
                    </p>
                  ) : (
                    <p className="text-sm text-zinc-300 dark:text-zinc-600 italic mb-4">暂无描述</p>
                  )}

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
                          >
                            <MoreHorizontal size={16} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="start"
                          className="w-36"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <DropdownMenuItem onClick={() => openEdit(p)}>
                            <Pencil size={14} />
                            编辑
                          </DropdownMenuItem>
                          {p.status !== "archived" ? (
                            <DropdownMenuItem onClick={() => handleArchive(p)}>
                              <Archive size={14} />
                              归档
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onClick={() => handleUnarchive(p)}>
                              <Undo2 size={14} />
                              取消归档
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => setDeleteId(p.id)}
                            className="text-red-500 focus:text-red-500 focus:bg-red-50 dark:focus:bg-red-950/30"
                          >
                            <Trash2 size={14} />
                            删除
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <ChevronRight
                      size={14}
                      className="text-zinc-300 dark:text-zinc-600 group-hover:text-violet-400 transition-colors ml-auto"
                    />
                  </div>
                </div>
              </div>
            ))}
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
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className="max-w-lg max-h-[90vh] flex flex-col"
          onOpenAutoFocus={editing ? (e) => e.preventDefault() : undefined}
        >
          <DialogHeader>
            <DialogTitle>{editing ? "编辑项目" : "新建项目"}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto py-4 space-y-4">
            <div className="space-y-2">
              <Label>项目名称 *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="输入项目名称"
              />
            </div>
            <div className="space-y-2">
              <Label>描述</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="项目描述（可选）"
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label>状态</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
        title="删除项目"
        description="确定删除此项目？关联的迭代/需求/缺陷也会被删除。"
        onConfirm={async () => {
          if (!deleteId) return;
          await deleteProject(deleteId);
          toast.success("项目已删除");
          setDeleteId(null);
          refresh();
        }}
      />

      <ConfirmDialog
        open={archiveTarget !== null}
        onOpenChange={(v) => {
          if (!v) setArchiveTarget(null);
        }}
        title="归档项目"
        description="归档后项目将变为只读，不会再出现在活跃列表中。确定归档？"
        confirmText="归档"
        onConfirm={async () => {
          if (!archiveTarget) return;
          await updateProject(archiveTarget.id, { status: "archived" } as any);
          toast.success("项目已归档");
          setArchiveTarget(null);
          refresh();
        }}
      />
    </div>
  );
}
