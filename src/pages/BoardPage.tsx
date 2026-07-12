import { Loader2, Settings } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { type Bug, getBug, getBugs, updateBug } from "../api/bugs";
import { getIterations, type Iteration } from "../api/iterations";
import { getProjects, type Project } from "../api/projects";
import {
  getRequirement,
  getRequirements,
  type Requirement,
  updateRequirement,
} from "../api/requirements";
import BoardView, { type BoardCard, type CardConfig, type GroupBy } from "../components/BoardView";
import { Button } from "../components/ui/button";
import { Checkbox } from "../components/ui/checkbox";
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
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "../components/ui/sheet";
import { Textarea } from "../components/ui/textarea";
import { useMenuConfig } from "../contexts/MenuContext";

const REQ_PRIORITY: Record<string, { color: string; label: string }> = {
  urgent: { color: "bg-orange-100 text-orange-700", label: "很高" },
  high: { color: "bg-red-100 text-red-700", label: "高" },
  medium: { color: "bg-yellow-100 text-yellow-700", label: "中" },
  low: { color: "bg-green-100 text-green-700", label: "低" },
};

const BUG_SEVERITY: Record<string, { color: string; label: string }> = {
  critical: { color: "bg-red-100 text-red-700", label: "致命" },
  major: { color: "bg-orange-100 text-orange-700", label: "严重" },
  minor: { color: "bg-yellow-100 text-yellow-700", label: "一般" },
  trivial: { color: "bg-zinc-100 text-zinc-600", label: "轻微" },
};

const REQ_STATUS: Record<string, string> = {
  pending: "待评估",
  todo: "待开发",
  in_progress: "开发中",
  testing: "测试中",
  done: "已完成",
  cancelled: "已取消",
};

const BUG_STATUS: Record<string, string> = {
  pending: "待确认",
  todo: "待修复",
  in_progress: "修复中",
  verifying: "待验证",
  closed: "已关闭",
};

function toCards(reqs: Requirement[], bugs: Bug[]): BoardCard[] {
  return [
    ...reqs
      .filter((r) => r.status !== "cancelled")
      .map((r) => ({
        id: r.id,
        type: "req" as const,
        autoId: r.autoId,
        title: r.title,
        status: r.status,
        badge: {
          color: REQ_PRIORITY[r.priority]?.color || "",
          label: REQ_PRIORITY[r.priority]?.label || "",
        },
        projectName: r.project?.name,
        projectStatus: r.project?.status,
        iterationName: r.iteration?.name,
        iterationStatus: r.iteration?.status,
      })),
    ...bugs.map((b) => ({
      id: b.id,
      type: "bug" as const,
      autoId: b.autoId,
      title: b.title,
      status: b.status,
      badge: {
        color: BUG_SEVERITY[b.severity]?.color || "",
        label: BUG_SEVERITY[b.severity]?.label || "",
      },
      projectName: b.project?.name,
      projectStatus: b.project?.status,
      iterationName: b.iteration?.name,
      iterationStatus: b.iteration?.status,
    })),
  ];
}

export default function BoardPage() {
  const { config: menuConfig } = useMenuConfig();
  // 卡片详情抽屉
  const [detailCard, setDetailCard] = useState<BoardCard | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailData, setDetailData] = useState<Requirement | Bug | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailIterations, setDetailIterations] = useState<Iteration[]>([]);
  const [detailEditing, setDetailEditing] = useState(false);
  const [detailForm, setDetailForm] = useState<Record<string, string>>({});

  const handleDetailSave = async () => {
    if (!detailCard || !detailData) return;
    const { title, status, iterationId, description } = detailForm;
    const payload: any = { title, status, description };
    if (iterationId) payload.iterationId = Number(iterationId);

    if (detailCard.type === "req") {
      if (detailForm.priority) payload.priority = detailForm.priority;
      await updateRequirement(detailCard.id, payload);
      toast.success("需求已更新");
    } else {
      if (detailForm.severity) payload.severity = detailForm.severity;
      if (detailForm.reproduceSteps) payload.reproduceSteps = detailForm.reproduceSteps;
      if (detailForm.expectedResult) payload.expectedResult = detailForm.expectedResult;
      if (detailForm.actualResult) payload.actualResult = detailForm.actualResult;
      await updateBug(detailCard.id, payload);
      toast.success("缺陷已更新");
    }
    setDetailEditing(false);
    // 刷新详情
    const data =
      detailCard.type === "req" ? await getRequirement(detailCard.id) : await getBug(detailCard.id);
    setDetailData(data);
  };

  const openDetail = async (card: BoardCard) => {
    setDetailCard(card);
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailEditing(false);
    try {
      const data = card.type === "req" ? await getRequirement(card.id) : await getBug(card.id);
      setDetailData(data);
      // 加载项目迭代列表
      const pId = card.type === "req" ? (data as Requirement).projectId : (data as Bug).projectId;
      getIterations(pId, 1, 999).then((res) => setDetailIterations(res.items));
    } catch {
      /* ignore */
    }
    setDetailLoading(false);
  };
  const [cards, setCards] = useState<BoardCard[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectFilter, setProjectFilter] = useState("all");

  // 卡片字段显隐配置（持久化到 localStorage）
  const [cardConfig, setCardConfig] = useState<CardConfig>(() => {
    try {
      const saved = localStorage.getItem("board-card-config");
      return saved
        ? JSON.parse(saved)
        : {
            showAutoId: true,
            showType: true,
            showBadge: true,
            showProject: true,
            showIteration: true,
          };
    } catch {
      return {
        showAutoId: true,
        showType: true,
        showBadge: true,
        showProject: true,
        showIteration: true,
      };
    }
  });

  const updateCardConfig = (key: keyof CardConfig) => {
    setCardConfig((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem("board-card-config", JSON.stringify(next));
      return next;
    });
  };

  const [groupBy, setGroupBy] = useState<GroupBy>(() => {
    return (localStorage.getItem("board-group-by") as GroupBy) || "projectStatus";
  });

  const fetchAll = useCallback(async () => {
    const [reqs, bugs, pjs] = await Promise.all([
      getRequirements({ pageSize: 999 }),
      getBugs({ pageSize: 999 }),
      getProjects(undefined, 1, 999),
    ]);
    setCards(toCards(reqs.items, bugs.items));
    setProjects(pjs.items);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const filtered =
    projectFilter === "all"
      ? cards
      : cards.filter((c) => {
          // 通过 projectName 匹配
          const p = projects.find((p) => String(p.id) === projectFilter);
          return p && c.projectName === p.name;
        });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-800">
          {menuConfig?.board?.label || "项目看板"}
        </h2>
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <Settings size={14} />
                卡片配置
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-48" align="end">
              <div className="space-y-2">
                <p className="text-xs font-medium text-zinc-500">卡片显示字段</p>
                {[
                  { key: "showAutoId" as const, label: "编号" },
                  { key: "showType" as const, label: "类型图标" },
                  { key: "showBadge" as const, label: "优先级/严重程度" },
                  { key: "showProject" as const, label: "所属项目" },
                  { key: "showIteration" as const, label: "所属迭代" },
                ].map(({ key, label }) => (
                  <div key={key} className="flex items-center gap-2">
                    <Checkbox
                      id={`cfg-${key}`}
                      checked={cardConfig[key]}
                      onCheckedChange={() => updateCardConfig(key)}
                    />
                    <Label htmlFor={`cfg-${key}`} className="text-xs cursor-pointer">
                      {label}
                    </Label>
                  </div>
                ))}
              </div>
            </PopoverContent>
          </Popover>
          <Select
            value={groupBy}
            onValueChange={(v) => {
              setGroupBy(v as GroupBy);
              localStorage.setItem("board-group-by", v);
            }}
          >
            <SelectTrigger className="w-32">
              <SelectValue placeholder="分组" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="projectStatus">项目状态</SelectItem>
              <SelectItem value="priority">按优先级</SelectItem>
              <SelectItem value="severity">按严重程度</SelectItem>
              <SelectItem value="iterationStatus">按迭代状态</SelectItem>
              <SelectItem value="reqStatus">按需求状态</SelectItem>
              <SelectItem value="bugStatus">按缺陷状态</SelectItem>
            </SelectContent>
          </Select>
          <Select value={projectFilter} onValueChange={setProjectFilter}>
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
        </div>
      </div>

      <BoardView
        cards={filtered}
        cardConfig={cardConfig}
        groupBy={groupBy}
        onCardClick={(card) => openDetail(card)}
      />

      {/* 详情抽屉 */}
      <Sheet open={detailOpen} onOpenChange={setDetailOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-xl max-h-full flex flex-col"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <SheetHeader>
            <SheetTitle>{detailCard?.type === "req" ? "📋 需求详情" : "🐛 缺陷详情"}</SheetTitle>
          </SheetHeader>
          {detailLoading ? (
            <div className="flex items-center justify-center flex-1">
              <Loader2 size={24} className="animate-spin text-zinc-400" />
            </div>
          ) : detailData ? (
            <div className="flex-1 overflow-y-auto py-4 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-zinc-500">
                  {detailCard?.type === "req" ? "需求名称" : "缺陷标题"}
                </Label>
                {detailEditing ? (
                  <Input
                    value={detailForm.title || ""}
                    onChange={(e) => setDetailForm({ ...detailForm, title: e.target.value })}
                    className="text-sm"
                  />
                ) : (
                  <Input value={detailData.title} readOnly className="text-sm" />
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-zinc-500">
                    {detailCard?.type === "req" ? "优先级" : "严重程度"}
                  </Label>
                  {detailCard?.type === "req" && detailEditing ? (
                    <Select
                      value={detailForm.priority || ""}
                      onValueChange={(v) => setDetailForm({ ...detailForm, priority: v })}
                    >
                      <SelectTrigger className="text-sm">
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
                  ) : detailCard?.type === "bug" && detailEditing ? (
                    <Select
                      value={detailForm.severity || ""}
                      onValueChange={(v) => setDetailForm({ ...detailForm, severity: v })}
                    >
                      <SelectTrigger className="text-sm">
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
                  ) : (
                    <Input
                      value={
                        detailCard?.type === "req"
                          ? REQ_PRIORITY[(detailData as Requirement).priority]?.label || ""
                          : BUG_SEVERITY[(detailData as Bug).severity]?.label || ""
                      }
                      readOnly
                      className="text-sm"
                    />
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-zinc-500">状态</Label>
                  {detailEditing ? (
                    <Select
                      value={detailForm.status || ""}
                      onValueChange={(v) => setDetailForm({ ...detailForm, status: v })}
                    >
                      <SelectTrigger className="text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(detailCard?.type === "req" ? REQ_STATUS : BUG_STATUS).map(
                          ([k, v]) => (
                            <SelectItem key={k} value={k}>
                              {v}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      value={
                        detailCard?.type === "req"
                          ? REQ_STATUS[(detailData as Requirement).status] || ""
                          : BUG_STATUS[(detailData as Bug).status] || ""
                      }
                      readOnly
                      className="text-sm"
                    />
                  )}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-zinc-500">所属迭代</Label>
                {detailEditing ? (
                  <Select
                    value={detailForm.iterationId || ""}
                    onValueChange={(v) => setDetailForm({ ...detailForm, iterationId: v })}
                  >
                    <SelectTrigger className="text-sm">
                      <SelectValue placeholder="不关联" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">不关联</SelectItem>
                      {detailIterations.map((it) => (
                        <SelectItem key={it.id} value={String(it.id)}>
                          {it.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input value={detailData.iteration?.name || "—"} readOnly className="text-sm" />
                )}
              </div>
              {detailCard?.type === "bug" && (
                <>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-zinc-500">重现步骤</Label>
                    {detailEditing ? (
                      <Textarea
                        value={detailForm.reproduceSteps || ""}
                        onChange={(e) =>
                          setDetailForm({ ...detailForm, reproduceSteps: e.target.value })
                        }
                        rows={3}
                        className="text-sm"
                      />
                    ) : (
                      <div className="text-sm text-zinc-700 bg-zinc-50 rounded-lg p-3 whitespace-pre-wrap">
                        {(detailData as Bug).reproduceSteps || "—"}
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-zinc-500">期望结果</Label>
                    {detailEditing ? (
                      <Textarea
                        value={detailForm.expectedResult || ""}
                        onChange={(e) =>
                          setDetailForm({ ...detailForm, expectedResult: e.target.value })
                        }
                        rows={3}
                        className="text-sm"
                      />
                    ) : (
                      <div className="text-sm text-zinc-700 bg-zinc-50 rounded-lg p-3 whitespace-pre-wrap">
                        {(detailData as Bug).expectedResult || "—"}
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-zinc-500">实际结果</Label>
                    {detailEditing ? (
                      <Textarea
                        value={detailForm.actualResult || ""}
                        onChange={(e) =>
                          setDetailForm({ ...detailForm, actualResult: e.target.value })
                        }
                        rows={3}
                        className="text-sm"
                      />
                    ) : (
                      <div className="text-sm text-zinc-700 bg-zinc-50 rounded-lg p-3 whitespace-pre-wrap">
                        {(detailData as Bug).actualResult || "—"}
                      </div>
                    )}
                  </div>
                </>
              )}
              <div className="space-y-1.5">
                <Label className="text-xs text-zinc-500">描述</Label>
                {detailEditing ? (
                  <Textarea
                    value={detailForm.description || ""}
                    onChange={(e) => setDetailForm({ ...detailForm, description: e.target.value })}
                    rows={3}
                    className="text-sm"
                  />
                ) : (
                  <div className="text-sm text-zinc-700 bg-zinc-50 rounded-lg p-3 whitespace-pre-wrap">
                    {detailData.description || "—"}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-sm text-zinc-400 text-center py-8">加载失败</div>
          )}
          <SheetFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDetailOpen(false);
                setDetailEditing(false);
              }}
            >
              关闭
            </Button>
            {detailEditing ? (
              <Button onClick={handleDetailSave}>保存</Button>
            ) : (
              <Button
                onClick={() => {
                  setDetailForm({
                    title: detailData.title || "",
                    priority:
                      detailCard?.type === "req" ? (detailData as Requirement).priority : "",
                    severity: detailCard?.type === "bug" ? (detailData as Bug).severity : "",
                    status: detailData.status || "",
                    iterationId: detailData.iterationId ? String(detailData.iterationId) : "",
                    reproduceSteps: (detailData as Bug).reproduceSteps || "",
                    expectedResult: (detailData as Bug).expectedResult || "",
                    actualResult: (detailData as Bug).actualResult || "",
                    description: detailData.description || "",
                  });
                  setDetailEditing(true);
                }}
              >
                编辑
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
