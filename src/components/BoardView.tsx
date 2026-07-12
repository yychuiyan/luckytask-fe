import { useMemo } from "react";

import { Badge } from "./ui/badge";

export interface BoardCard {
  id: number;
  type: "req" | "bug";
  autoId: string;
  title: string;
  status: string;
  badge: { color: string; label: string }; // 优先级或严重程度
  projectName?: string;
  projectStatus?: string; // 所属项目的状态
  iterationName?: string;
  iterationStatus?: string; // 所属迭代的状态
}

export interface CardConfig {
  showAutoId: boolean;
  showType: boolean;
  showBadge: boolean;
  showProject: boolean;
  showIteration: boolean;
}

export type GroupBy =
  "projectStatus" | "priority" | "severity" | "iterationStatus" | "reqStatus" | "bugStatus";

const PROJECT_STATUS_LABEL: Record<string, string> = {
  planning: "规划中",
  in_progress: "进行中",
  archived: "已归档",
};

const REQ_STATUS_LABEL: Record<string, string> = {
  pending: "待评估",
  todo: "待开发",
  in_progress: "开发中",
  testing: "测试中",
  done: "已完成",
  cancelled: "已取消",
};

const BUG_STATUS_LABEL: Record<string, string> = {
  pending: "待确认",
  todo: "待修复",
  in_progress: "修复中",
  verifying: "待验证",
  closed: "已关闭",
};

const IT_STATUS_LABEL: Record<string, string> = {
  planning: "规划中",
  in_progress: "进行中",
  done: "已完成",
};

const PRIORITY_LABELS = ["很高", "高", "中", "低"];
const SEVERITY_LABELS = ["致命", "严重", "一般", "轻微"];

interface GroupColumn {
  key: string;
  label: string;
  count: number;
  items: BoardCard[];
}

interface Props {
  cards: BoardCard[];
  cardConfig?: CardConfig;
  groupBy?: GroupBy;
  onCardClick?: (card: BoardCard) => void;
}

const DEFAULT_CONFIG: CardConfig = {
  showAutoId: true,
  showType: true,
  showBadge: true,
  showProject: true,
  showIteration: true,
};

const GROUP_COLORS = [
  "bg-blue-50 border-blue-200",
  "bg-yellow-50 border-yellow-200",
  "bg-purple-50 border-purple-200",
  "bg-orange-50 border-orange-200",
  "bg-green-50 border-green-200",
  "bg-pink-50 border-pink-200",
  "bg-cyan-50 border-cyan-200",
  "bg-amber-50 border-amber-200",
];

function CardView({
  card,
  config,
  onClick,
}: {
  card: BoardCard;
  config: CardConfig;
  onClick?: (card: BoardCard) => void;
}) {
  return (
    <div
      onClick={() => onClick?.(card)}
      className={`bg-white rounded-lg p-3 border shadow-sm hover:shadow-md transition-shadow ${onClick ? "cursor-pointer hover:border-blue-300" : ""}`}
    >
      {(config.showAutoId || config.showType) && (
        <div className="flex items-start justify-between gap-1 mb-1">
          {config.showAutoId && (
            <span className="text-xs font-mono text-zinc-400">{card.autoId}</span>
          )}
          {config.showType && <span className="text-xs">{card.type === "req" ? "📋" : "🐛"}</span>}
        </div>
      )}
      <p className="text-sm font-medium text-zinc-800 leading-snug mb-2">{card.title}</p>
      {(config.showBadge || config.showProject || config.showIteration) && (
        <div className="flex items-center gap-2 flex-wrap">
          {config.showBadge && (
            <Badge className={`${card.badge.color} border-0 text-xs`}>{card.badge.label}</Badge>
          )}
          {config.showProject && card.projectName && (
            <span className="text-xs text-zinc-400 truncate">{card.projectName}</span>
          )}
          {config.showIteration && card.iterationName && (
            <span className="text-xs text-zinc-400 truncate">📅{card.iterationName}</span>
          )}
        </div>
      )}
    </div>
  );
}

export default function BoardView({
  cards,
  cardConfig = DEFAULT_CONFIG,
  groupBy = "projectStatus",
  onCardClick,
}: Props) {
  // 分组时计算分组列
  const groupColumns = useMemo<GroupColumn[]>(() => {
    const groups = new Map<string, BoardCard[]>();

    // 预填所有可能的分组列（保证空列也显示）
    const presetOrder: string[] = [];
    switch (groupBy) {
      case "projectStatus":
        for (const v of Object.values(PROJECT_STATUS_LABEL)) {
          groups.set(v, []);
          presetOrder.push(v);
        }
        break;
      case "priority":
        for (const v of PRIORITY_LABELS) {
          groups.set(v, []);
          presetOrder.push(v);
        }
        break;
      case "severity":
        for (const v of SEVERITY_LABELS) {
          groups.set(v, []);
          presetOrder.push(v);
        }
        break;
      case "iterationStatus":
        for (const v of Object.values(IT_STATUS_LABEL)) {
          groups.set(v, []);
          presetOrder.push(v);
        }
        break;
      case "reqStatus":
        for (const v of Object.values(REQ_STATUS_LABEL)) {
          groups.set(v, []);
          presetOrder.push(v);
        }
        break;
      case "bugStatus":
        for (const v of Object.values(BUG_STATUS_LABEL)) {
          groups.set(v, []);
          presetOrder.push(v);
        }
        break;
    }

    for (const card of cards) {
      let key: string;
      switch (groupBy) {
        case "projectStatus":
          key = card.projectStatus
            ? PROJECT_STATUS_LABEL[card.projectStatus] || card.projectStatus
            : "__none__";
          break;
        case "priority":
          if (card.type !== "req") continue;
          key = card.badge.label || "__none__";
          break;
        case "severity":
          if (card.type !== "bug") continue;
          key = card.badge.label || "__none__";
          break;
        case "iterationStatus":
          key = card.iterationStatus
            ? IT_STATUS_LABEL[card.iterationStatus] || card.iterationStatus
            : "__none__";
          break;
        case "reqStatus":
          if (card.type !== "req") continue;
          key = REQ_STATUS_LABEL[card.status] || "__none__";
          break;
        case "bugStatus":
          if (card.type !== "bug") continue;
          key = BUG_STATUS_LABEL[card.status] || "__none__";
          break;
      }
      if (!groups.has(key)) {
        groups.set(key, []);
        presetOrder.push(key);
      }
      groups.get(key)!.push(card);
    }

    const order = presetOrder.filter((k) => groups.has(k));
    // 未归类追加到最后
    if (groups.has("__none__")) order.push("__none__");

    return order.map((key) => {
      const items = groups.get(key) || [];
      let label = key;
      if (key === "__none__") {
        switch (groupBy) {
          case "projectStatus":
            label = "未归类";
            break;
          case "priority":
            label = "未设置优先级";
            break;
          case "severity":
            label = "未设置严重程度";
            break;
          case "iterationStatus":
            label = "未分配迭代";
            break;
          case "reqStatus":
            label = "其他状态";
            break;
          case "bugStatus":
            label = "其他状态";
            break;
        }
      }
      return { key, label, count: items.length, items };
    });
  }, [cards, groupBy]);

  // 分组看板：每组一列
  const colCount = Math.max(groupColumns.length, 1);

  return (
    <div
      className="grid gap-3 min-h-[400px] overflow-x-auto"
      style={{ gridTemplateColumns: `repeat(${Math.min(colCount, 6)}, minmax(200px, 1fr))` }}
    >
      {groupColumns.map((col, idx) => (
        <div
          key={col.key}
          className={`rounded-xl border-2 ${GROUP_COLORS[idx % GROUP_COLORS.length]} p-3 flex flex-col`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-zinc-700 truncate">{col.label}</span>
            <span className="text-xs text-zinc-400 bg-white/60 rounded-full px-2 py-0.5 shrink-0">
              {col.count}
            </span>
          </div>

          <div className="space-y-2 flex-1">
            {col.items.map((card) => (
              <CardView
                key={`${card.type}-${card.id}`}
                card={card}
                config={cardConfig}
                onClick={onCardClick}
              />
            ))}
            {col.items.length === 0 && (
              <div className="flex items-center justify-center flex-1 text-xs text-zinc-300 py-8">
                暂无
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
