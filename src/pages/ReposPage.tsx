import dayjs from "dayjs";
import {
  CircleDot,
  Clock,
  ExternalLink,
  GitBranch,
  GitFork,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { getProjects, type Project } from "../api/projects";
import {
  type ContributionData,
  createRepo,
  deleteRepo,
  getContributions,
  getRepos,
  type Repo,
  updateRepo,
} from "../api/repos";
import GitHubHeatmap from "../components/GitHubHeatmap";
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
import { useMenuConfig } from "../contexts/MenuContext";

interface GitHubMeta {
  fullName: string;
  stars: number;
  forks: number;
  language: string;
  updatedAt: string;
  openIssues: number;
  description: string;
}

export default function ReposPage() {
  const { config: menuConfig } = useMenuConfig();
  const [repos, setRepos] = useState<Repo[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [projects, setProjects] = useState<Project[]>([]);
  const [metaMap, setMetaMap] = useState<Record<number, GitHubMeta | null>>({});
  const [dialogOpen, setDialogOpen] = useState(false);
  const [owner, setOwner] = useState("");
  const [repoName, setRepoName] = useState("");
  const [adding, setAdding] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [contributions, setContributions] = useState<Record<string, ContributionData | null>>({});
  const [contribLoading, setContribLoading] = useState(false);

  const fetchRepos = useCallback(async (p: number) => {
    const res = await getRepos(p, PAGE_SIZE);
    setRepos(res.items);
    setTotal(res.total);
    const meta: Record<number, GitHubMeta | null> = {};
    await Promise.all(
      res.items.map(async (r) => {
        try {
          const res = await fetch(`https://api.github.com/repos/${r.owner}/${r.repo}`);
          if (res.ok) {
            const j = await res.json();
            meta[r.id] = {
              fullName: j.full_name,
              stars: j.stargazers_count,
              forks: j.forks_count,
              language: j.language || "—",
              updatedAt: j.updated_at,
              openIssues: j.open_issues_count,
              description: j.description || "",
            };
          } else {
            meta[r.id] = null;
          }
        } catch {
          meta[r.id] = null;
        }
      }),
    );
    setMetaMap(meta);

    // 拉取唯一 owner 的贡献数据
    const owners = [...new Set(res.items.map((r: Repo) => r.owner))];
    if (owners.length > 0) {
      setContribLoading(true);
      const contribMap: Record<string, ContributionData | null> = {};
      await Promise.all(
        owners.map(async (o) => {
          try {
            contribMap[o] = await getContributions(o);
          } catch {
            contribMap[o] = null;
          }
        }),
      );
      setContributions(contribMap);
      setContribLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRepos(page);
    getProjects(undefined, 1, 999).then((pjs) => setProjects(pjs.items));
  }, [page, fetchRepos]);

  const refresh = () => fetchRepos(page);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const handleAdd = async () => {
    if (!owner.trim() || !repoName.trim()) return;
    setAdding(true);
    await createRepo({ owner: owner.trim(), repo: repoName.trim() });
    setOwner("");
    setRepoName("");
    setDialogOpen(false);
    setAdding(false);
    refresh();
  };

  const handleBind = async (repoId: number, projectId: string) => {
    await updateRepo(repoId, { projectId: projectId ? Number(projectId) : null });
    refresh();
  };

  const handleDelete = async (id: number) => {
    setDeleteId(id);
  };

  const doDelete = async () => {
    if (!deleteId) return;
    await deleteRepo(deleteId);
    setDeleteId(null);
    refresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800">
            <GitBranch size={18} className="text-zinc-600 dark:text-zinc-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-zinc-800 dark:text-zinc-200">
              {menuConfig?.repos?.label || "GitHub 仓库"}
            </h2>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">
              {total > 0 ? `共 ${total} 个仓库` : "绑定仓库查看动态"}
            </p>
          </div>
        </div>
        <Button
          onClick={() => {
            setOwner("");
            setRepoName("");
            setDialogOpen(true);
          }}
          size="sm"
          className="gap-1.5 text-xs"
        >
          <Plus size={14} />
          添加仓库
        </Button>
      </div>

      {/* Add dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>添加仓库</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>仓库地址</Label>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="owner"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  className="flex-1"
                  onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                  autoFocus
                />
                <span className="text-zinc-400 font-medium">/</span>
                <Input
                  placeholder="repo"
                  value={repoName}
                  onChange={(e) => setRepoName(e.target.value)}
                  className="flex-1"
                  onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                />
              </div>
              <p className="text-xs text-zinc-400">输入 GitHub 仓库的 owner 和仓库名</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleAdd} disabled={!owner.trim() || !repoName.trim() || adding}>
              确认添加
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {repos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-50 dark:bg-zinc-800 mb-4">
            <GitFork size={32} className="text-zinc-300 dark:text-zinc-600" />
          </div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">暂无仓库</p>
          <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1 mb-4">
            绑定 GitHub 仓库查看实时动态
          </p>
          <Button
            onClick={() => {
              setOwner("");
              setRepoName("");
              setDialogOpen(true);
            }}
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs"
          >
            <Plus size={14} />
            添加仓库
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {repos.map((r) => {
              const meta = metaMap[r.id];
              return (
                <div
                  key={r.id}
                  className="group relative overflow-hidden rounded-2xl border border-zinc-200/60 dark:border-zinc-700/60 bg-white dark:bg-zinc-800/60 p-5 transition-all hover:shadow-lg hover:border-zinc-300 dark:hover:border-zinc-600"
                >
                  {/* Decorative accent */}
                  <div className="absolute top-0 right-0 w-20 h-20 -mr-6 -mt-6 rounded-full bg-zinc-50 dark:bg-zinc-700/30 opacity-50 group-hover:scale-150 transition-transform duration-500" />

                  <div className="relative">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800 shrink-0">
                            <GitFork size={14} className="text-zinc-500 dark:text-zinc-400" />
                          </div>
                          <a
                            href={`https://github.com/${r.owner}/${r.repo}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-zinc-800 dark:text-zinc-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center gap-1 text-sm"
                          >
                            {r.owner}/{r.repo}
                            <ExternalLink
                              size={11}
                              className="opacity-0 group-hover:opacity-100 transition-opacity"
                            />
                          </a>
                        </div>
                        {meta?.description && (
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1 ml-9">
                            {meta.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {meta ? (
                      <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400 ml-9 mb-3 flex-wrap">
                        {meta.language && meta.language !== "—" && (
                          <span className="flex items-center gap-1">
                            <CircleDot size={10} className="text-yellow-500" />
                            {meta.language}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Star size={10} />
                          {meta.stars.toLocaleString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <GitFork size={10} />
                          {meta.forks.toLocaleString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock size={10} />
                          {dayjs(meta.updatedAt).format("MM-DD")}
                        </span>
                        <span className="flex items-center gap-1">
                          <CircleDot size={10} className="text-emerald-500" />
                          {meta.openIssues} Issues
                        </span>
                      </div>
                    ) : (
                      <div className="text-xs text-zinc-400 dark:text-zinc-500 ml-9 mb-3 animate-pulse">
                        加载仓库信息...
                      </div>
                    )}

                    <div className="flex items-center justify-between ml-9">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-zinc-400 dark:text-zinc-500">绑定:</span>
                        <Select
                          value={r.projectId ? String(r.projectId) : ""}
                          onValueChange={(v) => handleBind(r.id, v)}
                        >
                          <SelectTrigger className="h-7 w-32 text-[11px]">
                            <SelectValue placeholder="未绑定" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="">未绑定</SelectItem>
                            {projects.map((p) => (
                              <SelectItem key={p.id} value={String(p.id)}>
                                {p.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {r.projectId && (
                          <Badge className="bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400 border-0 text-[10px] font-medium">
                            已绑定
                          </Badge>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-zinc-300 dark:text-zinc-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                        onClick={() => handleDelete(r.id)}
                      >
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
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

      {/* GitHub 贡献热力图 */}
      {Object.keys(contributions).length > 0 && (
        <div className="space-y-4">
          {Object.entries(contributions).map(([owner, data]) => (
            <GitHubHeatmap key={owner} data={data} loading={contribLoading} />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(v) => {
          if (!v) setDeleteId(null);
        }}
        title="删除仓库"
        description="确定删除此仓库？"
        onConfirm={doDelete}
      />
    </div>
  );
}
