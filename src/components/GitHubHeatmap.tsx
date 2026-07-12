import { useMemo } from "react";

import type { ContributionData } from "../api/repos";

interface Props {
  data: ContributionData | null;
  loading?: boolean;
}

const DAY_LABELS = ["", "一", "", "三", "", "五", ""];

const LEGEND_COLORS = ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"];

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "short" });
}

function getMonthLabels(weeks: ContributionDay[][]): { label: string; col: number }[] {
  const months: { label: string; col: number }[] = [];
  let lastMonth = -1;
  weeks.forEach((week, col) => {
    const day = week.find((d) => d.date) || week[week.length - 1];
    if (!day) return;
    const m = new Date(day.date + "T00:00:00").getMonth();
    if (m !== lastMonth) {
      const monthNames = [
        "1月",
        "2月",
        "3月",
        "4月",
        "5月",
        "6月",
        "7月",
        "8月",
        "9月",
        "10月",
        "11月",
        "12月",
      ];
      months.push({ label: monthNames[m], col });
      lastMonth = m;
    }
  });
  return months;
}

interface ContributionDay {
  date: string;
  count: number;
  color: string;
}

export default function GitHubHeatmap({ data, loading }: Props) {
  const monthLabels = useMemo(() => (data?.weeks ? getMonthLabels(data.weeks) : []), [data]);

  if (loading) {
    return (
      <div className="bg-white dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/60 dark:border-zinc-700/60 p-5">
        <div className="animate-pulse space-y-3">
          <div className="h-4 w-32 bg-zinc-100 dark:bg-zinc-700 rounded" />
          <div className="h-28 bg-zinc-50 dark:bg-zinc-700/50 rounded-lg" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { weeks, totalContributions, owner } = data;
  const numWeeks = weeks.length;

  return (
    <div className="bg-white dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/60 dark:border-zinc-700/60 p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">{owner}</h3>
          <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">
            过去一年共 {totalContributions.toLocaleString()} 次贡献
          </p>
        </div>
      </div>

      {/* Heatmap - responsive */}
      <div className="flex flex-col w-full">
        {/* Month labels */}
        <div className="flex w-full" style={{ paddingLeft: "1.6rem" }}>
          {monthLabels.map((m, i) => {
            const nextCol = i + 1 < monthLabels.length ? monthLabels[i + 1].col : numWeeks;
            const span = nextCol - m.col;
            return (
              <div
                key={m.col}
                className="text-[10px] sm:text-xs text-zinc-400 leading-none pb-0.5"
                style={{ flex: span }}
              >
                {m.label}
              </div>
            );
          })}
        </div>

        {/* Grid + day labels */}
        <div className="flex w-full">
          {/* Day labels */}
          <div className="flex flex-col shrink-0 pr-1.5 pt-px" style={{ gap: 2, width: "1.4rem" }}>
            {DAY_LABELS.map((label, i) => (
              <div key={i} className="flex-1 flex items-center justify-end">
                <span className="text-[9px] sm:text-[10px] text-zinc-400 leading-none">
                  {label}
                </span>
              </div>
            ))}
          </div>

          {/* Cells grid */}
          <div className="flex flex-1" style={{ gap: 2 }}>
            {weeks.map((week, col) => (
              <div key={col} className="flex-1 flex flex-col" style={{ gap: 2 }}>
                {Array.from({ length: 7 }).map((_, row) => {
                  const day = week[row];
                  if (!day) {
                    return <div key={row} className="aspect-square w-full rounded-sm" />;
                  }
                  const bg = day.count === 0 ? "#ebedf0" : day.color;
                  return (
                    <div
                      key={row}
                      className="aspect-square w-full rounded-sm dark:brightness-90"
                      style={{ backgroundColor: bg }}
                      title={`${formatDate(day.date)}: ${day.count} 次贡献`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-end gap-0.5 mt-2">
          <span className="text-[9px] sm:text-[10px] text-zinc-400 mr-1">少</span>
          {LEGEND_COLORS.map((color, i) => (
            <div
              key={i}
              className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-sm dark:brightness-90"
              style={{ backgroundColor: color }}
            />
          ))}
          <span className="text-[9px] sm:text-[10px] text-zinc-400 ml-1">多</span>
        </div>
      </div>
    </div>
  );
}
