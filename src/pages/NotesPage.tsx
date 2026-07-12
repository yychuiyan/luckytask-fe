import dayjs from "dayjs";
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  FileText,
  FolderOpen,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import {
  createMemo,
  deleteMemo,
  type FolderInfo,
  getFolders,
  getMemos,
  type Memo,
  updateMemo,
} from "../api/memos";
import { getProjects, type Project } from "../api/projects";
import { Button } from "../components/ui/button";
import { ConfirmDialog } from "../components/ui/confirm-dialog";
import { Input } from "../components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Textarea } from "../components/ui/textarea";

const PRESET_FOLDERS = ["技术方案", "代码片段", "日报周报", "会议记录"];

export default function NotesPage() {
  const [memos, setMemos] = useState<Memo[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [folders, setFolders] = useState<FolderInfo[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedFolder, setSelectedFolder] = useState("all");
  const [selectedMemo, setSelectedMemo] = useState<Memo | null>(null);
  const [preview, setPreview] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // 编辑状态
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [folder, setFolder] = useState("");
  const [projectId, setProjectId] = useState("");
  const [keyword, setKeyword] = useState("");

  const fetchData = useCallback(
    async (p: number) => {
      const [ms, fs, ps] = await Promise.all([
        getMemos({
          folder: selectedFolder !== "all" ? selectedFolder : undefined,
          keyword: keyword || undefined,
          page: p,
          pageSize: PAGE_SIZE,
        }),
        getFolders(),
        getProjects(undefined, 1, 999),
      ]);
      setMemos(ms.items);
      setTotal(ms.total);
      setFolders(fs);
      setProjects(ps.items);
    },
    [selectedFolder, keyword],
  );

  useEffect(() => {
    fetchData(page);
  }, [page, fetchData]);

  const selectMemo = (m: Memo) => {
    setSelectedMemo(m);
    setTitle(m.title);
    setContent(m.content || "");
    setFolder(m.folder || "");
    setProjectId(m.projectId ? String(m.projectId) : "");
    setPreview(false);
  };

  const newMemo = () => {
    setSelectedMemo(null);
    setTitle("");
    setContent("");
    setFolder(selectedFolder !== "all" ? selectedFolder : "");
    setProjectId("");
    setPreview(false);
  };

  const saveMemo = async () => {
    if (!title.trim()) return;
    if (selectedMemo) {
      await updateMemo(selectedMemo.id, {
        title: title.trim(),
        content,
        folder: folder || "",
        projectId: projectId ? Number(projectId) : null,
      } as any);
    } else {
      const created = await createMemo({
        title: title.trim(),
        content,
        folder: folder || "",
        projectId: projectId ? Number(projectId) : null,
      } as any);
      setSelectedMemo(created);
    }
    fetchData(page);
  };

  const deleteCurrent = () => {
    setDeleteOpen(true);
  };

  const doDelete = async () => {
    if (!selectedMemo) return;
    await deleteMemo(selectedMemo.id);
    setSelectedMemo(null);
    setDeleteOpen(false);
    fetchData(page);
  };

  // 合并预设文件夹和实际文件夹
  const allFolders = [...new Set([...PRESET_FOLDERS, ...folders.map((f) => f.name)])];
  const folderCounts: Record<string, number> = {};
  folders.forEach((f) => {
    folderCounts[f.name] = f.count;
  });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="flex gap-0 h-[calc(100vh-8rem)]">
      {/* 左侧面板 */}
      <div className="w-56 shrink-0 bg-white rounded-xl border flex flex-col">
        <div className="p-3 border-b">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <Input
              placeholder="搜索..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="pl-8 h-8 text-sm"
            />
          </div>
        </div>

        {/* 文件夹列表 */}
        <div className="flex-1 overflow-auto p-2">
          <button
            onClick={() => {
              setSelectedFolder("all");
              setPage(1);
            }}
            className={`flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors ${
              selectedFolder === "all"
                ? "bg-blue-50 text-blue-700 font-medium"
                : "text-zinc-600 hover:bg-zinc-50"
            }`}
          >
            <FileText size={14} />
            <span className="flex-1 text-left">全部</span>
            <span className="text-xs text-zinc-400">{total}</span>
          </button>

          {allFolders.map((f) => (
            <button
              key={f}
              onClick={() => {
                setSelectedFolder(f);
                setPage(1);
              }}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors ${
                selectedFolder === f
                  ? "bg-blue-50 text-blue-700 font-medium"
                  : "text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              <FolderOpen size={14} />
              <span className="flex-1 text-left truncate">{f}</span>
              <span className="text-xs text-zinc-400">{folderCounts[f] || 0}</span>
            </button>
          ))}
        </div>

        {/* 备忘录列表 + 分页 */}
        <div className="border-t p-2 flex-1 overflow-auto">
          {memos.length === 0 ? (
            <p className="text-xs text-zinc-400 text-center py-4">暂无备忘录</p>
          ) : (
            memos.map((m) => (
              <button
                key={m.id}
                onClick={() => selectMemo(m)}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors ${
                  selectedMemo?.id === m.id
                    ? "bg-blue-50 text-blue-700"
                    : "text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                <ChevronRight size={12} className="shrink-0" />
                <span className="truncate">{m.title}</span>
              </button>
            ))
          )}
          {total > PAGE_SIZE && (
            <div className="flex items-center justify-center gap-1 pt-2 border-t mt-2">
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft size={14} />
              </Button>
              <span className="text-xs text-zinc-400">
                {page}/{totalPages}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight size={14} />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* 右侧编辑器 */}
      <div className="flex-1 bg-white rounded-xl border flex flex-col">
        {!selectedMemo && !title && (
          <div className="flex items-center justify-center flex-1 text-zinc-400">
            <div className="text-center">
              <FileText size={48} className="mx-auto mb-3 text-zinc-300" />
              <p className="text-lg mb-1">备忘录</p>
              <p className="text-sm mb-4">选择一个备忘录或新建一个</p>
              <Button onClick={newMemo} className="gap-2">
                <Plus size={14} />
                新建备忘录
              </Button>
            </div>
          </div>
        )}

        {(selectedMemo || title !== "" || (!selectedMemo && title === "" && content === "")) && (
          <>
            {/* 工具栏 */}
            <div className="flex items-center gap-3 p-4 border-b">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="标题..."
                className="flex-1 border-0 text-lg font-semibold px-0 focus-visible:ring-0"
              />
              <Button
                variant="ghost"
                size="sm"
                className="gap-1"
                onClick={() => setPreview(!preview)}
              >
                {preview ? (
                  <>
                    <Edit3 size={14} />
                    编辑
                  </>
                ) : (
                  <>
                    <Eye size={14} />
                    预览
                  </>
                )}
              </Button>
              <Button size="sm" className="gap-1" onClick={saveMemo} disabled={!title.trim()}>
                保存
              </Button>
              {selectedMemo && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-red-500 h-8 w-8"
                  onClick={deleteCurrent}
                >
                  <Trash2 size={14} />
                </Button>
              )}
            </div>

            {/* 内容区 */}
            <div className="flex-1 overflow-auto p-4">
              {preview ? (
                <div className="prose prose-sm max-w-none text-zinc-800 whitespace-pre-wrap">
                  {content || <span className="text-zinc-300">暂无内容</span>}
                </div>
              ) : (
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Markdown 内容..."
                  className="h-full min-h-[300px] border-0 resize-none focus-visible:ring-0 text-sm font-mono leading-relaxed"
                />
              )}
            </div>

            {/* 底部信息栏 */}
            <div className="flex items-center justify-between px-4 py-2.5 border-t text-xs text-zinc-400 bg-zinc-50 rounded-b-xl">
              <div className="flex items-center gap-3">
                <span>文件夹:</span>
                <select
                  value={folder}
                  onChange={(e) => setFolder(e.target.value)}
                  className="bg-transparent border rounded px-1.5 py-0.5 text-xs focus:outline-none"
                >
                  <option value="">未分类</option>
                  {PRESET_FOLDERS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                  {folders
                    .filter((f) => !PRESET_FOLDERS.includes(f.name))
                    .map((f) => (
                      <option key={f.name} value={f.name}>
                        {f.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex items-center gap-3">
                <span>关联项目:</span>
                <Select value={projectId} onValueChange={setProjectId}>
                  <SelectTrigger className="h-6 w-32 text-xs border-0 bg-transparent">
                    <SelectValue placeholder="无" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">无</SelectItem>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {selectedMemo && (
                  <span>
                    {dayjs(selectedMemo.createdAt).format("MM-DD 创建")} ·{" "}
                    {dayjs(selectedMemo.updatedAt).format("MM-DD 更新")}
                  </span>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="删除备忘录"
        description="确定删除此备忘录？"
        onConfirm={doDelete}
      />
    </div>
  );
}
