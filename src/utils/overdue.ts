import type { Installment } from "../types";

/** 是否逾期只认接口给的 is_overdue/status，前端不按本地时间推算（时区与服务器口径可能不同）。 */
export function rowIsOverdue(row: Installment): boolean {
  return row.is_overdue || row.status === "overdue";
}

export function overdueText(row: Installment): string {
  return `已逾期 ${row.overdue_days} 天`;
}

export function byDueDate(a: Installment, b: Installment): number {
  if (a.due_date === b.due_date) return a.seq - b.seq;
  return a.due_date < b.due_date ? -1 : 1;
}

export function sortByDueDate(rows: Installment[]): Installment[] {
  return [...rows].sort(byDueDate);
}

