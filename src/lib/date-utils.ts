import dayjs from "dayjs";

/** 计算两个日期之间的周期文本 */
export function computePeriod(
  startDate: string | null,
  endDate: string | null,
): { text: string; color: string } | null {
  if (!startDate || !endDate) return null;
  const start = dayjs(startDate);
  const end = dayjs(endDate);
  const totalDays = end.diff(start, "day") + 1;
  if (totalDays <= 0) return { text: "异常", color: "text-red-500" };

  const years = Math.floor(totalDays / 365);
  const remainingAfterYears = totalDays % 365;
  const months = Math.floor(remainingAfterYears / 30);
  const days = remainingAfterYears % 30;

  const parts: string[] = [];
  if (years > 0) parts.push(`${years}年`);
  if (months > 0) parts.push(`${months}月`);
  if (days > 0) parts.push(`${days}天`);

  return { text: parts.join("") || `${totalDays}天`, color: "text-zinc-500 dark:text-zinc-400" };
}

/** 判断待办是否已延期 */
export function isTodoOverdue(dueDate: string | null, status: string): boolean {
  return (
    !!dueDate &&
    dayjs(dueDate).isBefore(dayjs().startOf("day")) &&
    status !== "done" &&
    status !== "cancelled"
  );
}

/** 计算剩余天数 */
export function getRemainingDays(
  dueDate: string | null,
  status: string,
): { text: string; overdue: boolean } | null {
  if (!dueDate) return null;
  const days = dayjs(dueDate).diff(dayjs().startOf("day"), "day");
  if (status === "done" || status === "cancelled") return { text: "0天", overdue: false };
  if (days < 0) return { text: `逾期${Math.abs(days)}天`, overdue: true };
  if (days === 0) return { text: "今天", overdue: false };
  return { text: `剩${days}天`, overdue: false };
}
