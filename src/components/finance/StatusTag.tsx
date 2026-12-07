import type { InstallmentStatus } from "../../types";

export interface StatusMeta {
  text: string;
  background: string;
}

/** 六种状态六种颜色：颜色只在这里定义一次，标签与图例共用同一张表。 */
export const STATUS_META: Record<InstallmentStatus, StatusMeta> = {
  planned: { text: "待收", background: "#475569" },
  partial: { text: "部分已收", background: "#2563EB" },
  settled: { text: "已收齐", background: "#059669" },
  overdue: { text: "逾期", background: "#DC2626" },
  waived: { text: "减免", background: "#7C3AED" },
  void: { text: "作废", background: "#9CA3AF" },
};

export const STATUS_ORDER: InstallmentStatus[] = [
  "planned",
  "partial",
  "settled",
  "overdue",
  "waived",
  "void",
];

export function StatusTag({ status }: { status: InstallmentStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className="status-tag"
      data-testid="status-tag"
      data-status={status}
      style={{
        backgroundColor: meta.background,
        color: "#ffffff",
        textDecoration: status === "void" ? "line-through" : "none",
      }}
    >
      {meta.text}
    </span>
  );
}

