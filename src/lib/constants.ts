/** 待办状态配置 — TodoListPage / TodoBoardView 共用 */
export const TODO_STATUS: Record<string, { color: string; label: string }> = {
  pending: {
    color: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
    label: "待开始",
  },
  in_progress: {
    color: "bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400",
    label: "进行中",
  },
  done: {
    color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400",
    label: "已完成",
  },
  cancelled: {
    color: "bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500",
    label: "已取消",
  },
  overdue: {
    color: "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400",
    label: "已延期",
  },
};

/** 四象限优先级配置 — HomePage / TodoListPage 共用 */
export const PRIORITY_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  urgent_important: {
    color: "text-red-700 dark:text-red-400",
    bg: "bg-red-100 dark:bg-red-950/30",
    label: "重要紧急",
  },
  not_urgent_important: {
    color: "text-orange-700 dark:text-orange-400",
    bg: "bg-orange-100 dark:bg-orange-950/30",
    label: "重要不紧急",
  },
  urgent_not_important: {
    color: "text-yellow-700 dark:text-yellow-400",
    bg: "bg-yellow-100 dark:bg-yellow-950/30",
    label: "紧急不重要",
  },
  not_urgent_not_important: {
    color: "text-zinc-600 dark:text-zinc-400",
    bg: "bg-zinc-100 dark:bg-zinc-800",
    label: "不重要不紧急",
  },
};
